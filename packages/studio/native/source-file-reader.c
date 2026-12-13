/* Explicit selected text-file transport only; never walks repositories or executes source. */
#include <sys/types.h>
#include <sys/stat.h>
#include <sys/resource.h>
#include <fcntl.h>
#include <unistd.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <ctype.h>
#include <errno.h>
#define FLAGS (O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC)
#define CAP 8192
static int fds[128],parents[128],count=0,owned[128];
static char names[128][256];static struct stat initial[128];static unsigned char bytes[CAP];
static int done(int status){for(int i=count-1;i>=0;i--)close(fds[i]);return status;}
static int number(const char *s,uint64_t *v){if(!s||!*s||strlen(s)>20||(s[0]=='0'&&s[1]))return 0;for(const char *p=s;*p;p++)if(*p<'0'||*p>'9')return 0;errno=0;char *end;*v=strtoull(s,&end,10);return !errno&&!*end;}
static int same(struct stat *a,struct stat *b){return a->st_dev==b->st_dev&&a->st_ino==b->st_ino&&a->st_mode==b->st_mode&&a->st_uid==b->st_uid&&a->st_nlink==b->st_nlink;}
/* Unowned ancestors (e.g. /private/tmp) have unrelated directory churn.
 * Keep identity/mode/owner and named bindings; file/owned-root checks retain nlink/ctime. */
static int ancestor(struct stat *a,struct stat *b){return a->st_dev==b->st_dev&&a->st_ino==b->st_ino&&a->st_mode==b->st_mode&&a->st_uid==b->st_uid;}
static int stable(struct stat *a,struct stat *b){return same(a,b)
#ifdef __APPLE__
 &&a->st_ctimespec.tv_sec==b->st_ctimespec.tv_sec&&a->st_ctimespec.tv_nsec==b->st_ctimespec.tv_nsec
#endif
 ;}
static int dir(int parent,const char *name,int owner){if(count>=128)return -1;int fd=parent<0?open("/",FLAGS):openat(parent,name,FLAGS);if(fd<0)return -1;struct stat s;if(fstat(fd,&s)||!S_ISDIR(s.st_mode)||(owner&&(s.st_uid!=getuid()||(s.st_mode&0022)))){close(fd);return -1;}int at=count++;fds[at]=fd;parents[at]=parent;owned[at]=owner;strcpy(names[at],name);initial[at]=s;return fd;}
static int canonical(const char *s,int absolute){size_t n=strlen(s);if(!n||n>(absolute?4095:256)||(absolute&&(s[0]!='/'||n<2))||s[n-1]=='/')return 0;const char *p=s+(absolute?1:0);while(*p){const char *end=strchr(p,'/');size_t len=end?(size_t)(end-p):strlen(p);if(!len||len>255||(len==1&&*p=='.')||(len==2&&!strncmp(p,"..",2)))return 0;for(size_t i=0;i<len;i++)if((unsigned char)p[i]<32||(unsigned char)p[i]==127||p[i]=='\\')return 0;if(!end)break;p=end+1;}return 1;}
static int selected(const char *s){if(!canonical(s,0)||*s=='/')return 0;char copy[257];strcpy(copy,s);char *save=NULL,*p=strtok_r(copy,"/",&save),*last=NULL;while(p){if(*p=='.')return 0;char lower[256];size_t n=strlen(p);for(size_t i=0;i<=n;i++)lower[i]=(char)tolower((unsigned char)p[i]);if(!strcmp(lower,"credentials")||!strncmp(lower,"credentials.",12)||!strcmp(lower,"auth.json")||!strcmp(lower,"key.properties")||!strcmp(lower,"googleservice-info.plist")||!strcmp(lower,"google-services.json")||!strncmp(lower,"secret",6))return 0;last=p;p=strtok_r(NULL,"/",&save);}if(!last)return 0;const char *ext=strrchr(last,'.');if(!ext)return !strcmp(last,"Dockerfile")||!strcmp(last,"Makefile");const char *allowed[]={".dart",".ts",".tsx",".js",".jsx",".mjs",".cjs",".json",".yaml",".yml",".md",".txt",".sql",".go",".py",".rs",".java",".kt",".swift",".c",".h",".cpp",".cs",".rb",".graphql",".proto",".html",".css",".scss",".xml",".toml",".gradle",".arb",".plist",".xcconfig",".pbxproj"};int ok=0;for(size_t i=0;i<sizeof(allowed)/sizeof(*allowed);i++)if(!strcasecmp(ext,allowed[i]))ok=1;if(!ok)return 0;char lower[257];for(size_t i=0;i<=strlen(s);i++)lower[i]=(char)tolower((unsigned char)s[i]);return strcasecmp(ext,".sql")||(strstr(lower,"dump")==NULL&&strstr(lower,"backup")==NULL);}
int main(int argc,char **argv){if(argc!=8)return 2;const char *root=argv[1],*project=argv[4],*path=argv[7];uint64_t rd,ri,pd,pi;if(!canonical(root,1)||!canonical(project,1)||!selected(path)||!number(argv[2],&rd)||!number(argv[3],&ri)||!number(argv[5],&pd)||!number(argv[6],&pi))return 2;size_t rn=strlen(root),pn=strlen(project);if(rn>pn||strncmp(root,project,rn)||(rn<pn&&project[rn]!='/'))return 2;
 struct rlimit limit={1,1};if(setrlimit(RLIMIT_CPU,&limit))return 2;limit.rlim_cur=limit.rlim_max=0;if(setrlimit(RLIMIT_CORE,&limit))return 2;
 int current=dir(-1,"",0),seen=0;if(current<0)return done(2);char part[256];for(size_t start=1;start<pn;){size_t end=start;while(end<pn&&project[end]!='/')end++;memcpy(part,project+start,end-start);part[end-start]=0;current=dir(current,part,end>=rn);if(current<0)return done(2);if(end==rn){struct stat *s=&initial[count-1];if((uint64_t)s->st_dev!=rd||(uint64_t)s->st_ino!=ri)return done(2);seen=1;}start=end+1;}struct stat s;if(!seen||fstat(current,&s)||(uint64_t)s.st_dev!=pd||(uint64_t)s.st_ino!=pi)return done(2);
 size_t n=strlen(path),start=0;for(;;){size_t end=start;while(end<n&&path[end]!='/')end++;memcpy(part,path+start,end-start);part[end-start]=0;if(end==n)break;current=dir(current,part,1);if(current<0)return done(2);start=end+1;}
 int file=openat(current,part,O_RDONLY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC);if(file<0)return done(2);struct stat a,b;int result=2;if(fstat(file,&a)||!S_ISREG(a.st_mode)||a.st_uid!=getuid()||a.st_nlink!=1||(a.st_mode&0022)||a.st_size<1||a.st_size>CAP)goto finish;
 size_t used=0;while(used<(size_t)a.st_size){ssize_t r=read(file,bytes+used,(size_t)a.st_size-used);if(r<0&&errno==EINTR)continue;if(r<=0)goto finish;used+=(size_t)r;}unsigned char extra;if(read(file,&extra,1)!=0||fstat(file,&b)||!stable(&a,&b)||a.st_size!=b.st_size||fstatat(current,part,&s,AT_SYMLINK_NOFOLLOW)||!stable(&b,&s))goto finish;
#ifdef __APPLE__
 if(a.st_mtimespec.tv_sec!=b.st_mtimespec.tv_sec||a.st_mtimespec.tv_nsec!=b.st_mtimespec.tv_nsec)goto finish;
#endif
 for(int i=0;i<count;i++){if(fstat(fds[i],&s)||!(owned[i]?stable(&initial[i],&s):ancestor(&initial[i],&s))||!S_ISDIR(s.st_mode)||(owned[i]&&(s.st_uid!=getuid()||(s.st_mode&0022))))goto finish;if(parents[i]>=0&&(fstatat(parents[i],names[i],&s,AT_SYMLINK_NOFOLLOW)||!(owned[i]?stable(&initial[i],&s):ancestor(&initial[i],&s))))goto finish;}
 for(size_t sent=0;sent<used;){ssize_t r=write(STDOUT_FILENO,bytes+sent,used-sent);if(r<0&&errno==EINTR)continue;if(r<=0)goto finish;sent+=(size_t)r;}result=0;
 finish:close(file);return done(result);
}

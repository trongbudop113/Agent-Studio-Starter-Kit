/* Trusted bounded Git loose-object transport. Never executes repository code.
 * Every directory component is opened relative to a pinned descriptor; no symlink traversal.
 * stdout is compressed object bytes only, emitted after all validation/read checks pass.
 */
#include <sys/types.h>
#include <sys/stat.h>
#include <sys/resource.h>
#include <fcntl.h>
#include <unistd.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include <limits.h>
#include <dirent.h>
#include <stdio.h>

#define MAX_BYTES (8*1024*1024)
#define DIR_FLAGS (O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC)
static int fds[128], nfds=0;
static unsigned char bytes[MAX_BYTES];
static int track(int fd){if(fd<0||nfds>=128){if(fd>=0)close(fd);return -1;}fds[nfds++]=fd;return fd;}
static int fail(void){for(int i=nfds-1;i>=0;i--)close(fds[i]);return 2;}
static int missing(void){fail();return 3;}
static int decimal(const char *s,uint64_t *v){if(!s||!*s||strlen(s)>20)return 0;for(const char *p=s;*p;p++)if(*p<'0'||*p>'9')return 0;if(s[0]=='0'&&s[1])return 0;errno=0;char *end;unsigned long long n=strtoull(s,&end,10);if(errno||*end)return 0;*v=(uint64_t)n;return 1;}
static int identity(struct stat *s,uint64_t dev,uint64_t ino){return (uint64_t)s->st_dev==dev&&(uint64_t)s->st_ino==ino;}
static int directory(int fd,int owned){struct stat s;return fstat(fd,&s)==0&&S_ISDIR(s.st_mode)&&(!owned||(s.st_uid==getuid()&&(s.st_mode&0022)==0));}
static int canonical(const char *s){size_t n=strlen(s);if(n<2||n>=4096||s[0]!='/'||s[n-1]=='/')return 0;const char *p=s+1;while(*p){const char *end=strchr(p,'/');size_t len=end?(size_t)(end-p):strlen(p);if(!len||len>255||(len==1&&p[0]=='.')||(len==2&&p[0]=='.'&&p[1]=='.'))return 0;for(size_t i=0;i<len;i++)if((unsigned char)p[i]<32||p[i]==127)return 0;if(!end)break;p=end+1;}return 1;}
static int text_file(int directory_fd,const char *name,char *out,size_t capacity){
 int fd=openat(directory_fd,name,O_RDONLY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC);if(fd<0)return 0;struct stat a,b;int valid=0;
 if(fstat(fd,&a)||!S_ISREG(a.st_mode)||a.st_uid!=getuid()||a.st_nlink!=1||(a.st_mode&0022)||a.st_size<1||(uint64_t)a.st_size>=capacity)goto done;
 size_t used=0;while(used<(size_t)a.st_size){ssize_t n=read(fd,out+used,(size_t)a.st_size-used);if(n<0&&errno==EINTR)continue;if(n<=0)goto done;used+=(size_t)n;}unsigned char extra;if(read(fd,&extra,1)!=0||memchr(out,0,used)||fstat(fd,&b)||a.st_dev!=b.st_dev||a.st_ino!=b.st_ino||a.st_size!=b.st_size||b.st_nlink!=1||b.st_uid!=getuid()||(b.st_mode&0022))goto done;
#ifdef __APPLE__
 if(a.st_mtimespec.tv_sec!=b.st_mtimespec.tv_sec||a.st_mtimespec.tv_nsec!=b.st_mtimespec.tv_nsec||a.st_ctimespec.tv_sec!=b.st_ctimespec.tv_sec||a.st_ctimespec.tv_nsec!=b.st_ctimespec.tv_nsec)goto done;
#endif
 out[used]=0;valid=1;
 done:close(fd);return valid;
}
static int selected_work=-1,selected_metadata=-1;
static char expected_gitfile[8192],expected_backlink[8192];
static int relationship_valid(void){if(selected_work<0)return 1;char data[4097];return text_file(selected_work,".git",data,sizeof(data))&&strcmp(data,expected_gitfile)==0&&text_file(selected_metadata,"commondir",data,sizeof(data))&&strcmp(data,"../..\n")==0&&text_file(selected_metadata,"gitdir",data,sizeof(data))&&strcmp(data,expected_backlink)==0;}
int main(int argc,char **argv){
 if(argc!=8&&argc!=11)return 2;
 const char *root=argv[1],*project=argv[4],*request=argv[7],*oid=request;uint64_t rd,ri,pd,pi;int operation=0;size_t maximum=262144;
 if(!canonical(root)||!canonical(project)||!decimal(argv[2],&rd)||!decimal(argv[3],&ri)||!decimal(argv[5],&pd)||!decimal(argv[6],&pi))return 2;
 if(strcmp(request,"pack-list")==0){operation=1;oid=NULL;}else if(strncmp(request,"pack:",5)==0){operation=2;oid=request+5;maximum=MAX_BYTES;}else if(strncmp(request,"index:",6)==0){operation=3;oid=request+6;maximum=1024*1024;}
 if(oid){if(strlen(oid)!=40)return 2;for(int i=0;i<40;i++)if(!((oid[i]>='0'&&oid[i]<='9')||(oid[i]>='a'&&oid[i]<='f')))return 2;}
 size_t rootlen=strlen(root),plen=strlen(project);if(rootlen>plen||strncmp(root,project,rootlen)||(rootlen<plen&&project[rootlen]!='/'))return 2;
 struct rlimit limit={1,1};if(setrlimit(RLIMIT_CPU,&limit))return 2;limit.rlim_cur=limit.rlim_max=0;if(setrlimit(RLIMIT_CORE,&limit))return 2;
 int current=track(open("/",DIR_FLAGS));if(current<0)return fail();
 char part[256];size_t start=1;int root_seen=0,root_index=128;
 while(start<plen){size_t end=start;while(end<plen&&project[end]!='/')end++;size_t len=end-start;memcpy(part,project+start,len);part[len]=0;
  current=track(openat(current,part,DIR_FLAGS));if(current<0||!directory(current,end>=rootlen))return fail();
  if(end==rootlen){struct stat s;if(fstat(current,&s)||!identity(&s,rd,ri))return fail();root_seen=1;root_index=nfds-1;}
  start=end+1;
 }
 struct stat project_stat;if(!root_seen||fstat(current,&project_stat)||!identity(&project_stat,pd,pi))return fail();
 int git=track(openat(current,".git",DIR_FLAGS));if(git<0||!directory(git,1))return fail();
 if(argc==11){const char *worktree=argv[8];uint64_t wd,wi;size_t wlen=strlen(worktree);if(!canonical(worktree)||!decimal(argv[9],&wd)||!decimal(argv[10],&wi)||wlen<=plen||strncmp(project,worktree,plen)||worktree[plen]!='/')return fail();
  int work=current;size_t start_at=plen+1;while(start_at<wlen){size_t end=start_at;while(end<wlen&&worktree[end]!='/')end++;size_t length=end-start_at;memcpy(part,worktree+start_at,length);part[length]=0;work=track(openat(work,part,DIR_FLAGS));if(work<0||!directory(work,1))return fail();start_at=end+1;}
  struct stat ws;if(fstat(work,&ws)||!identity(&ws,wd,wi))return fail();char data[4097],prefix_path[8192],expected[8192];int prefix_length=snprintf(prefix_path,sizeof(prefix_path),"gitdir: %s/.git/worktrees/",project);if(prefix_length<0||(size_t)prefix_length>=sizeof(prefix_path)||!text_file(work,".git",data,sizeof(data))||strncmp(data,prefix_path,(size_t)prefix_length))return fail();
  size_t length=strlen(data);if(length<=(size_t)prefix_length+1||data[length-1]!='\n')return fail();size_t component=length-(size_t)prefix_length-1;if(component>128)return fail();char metadata_name[129];memcpy(metadata_name,data+prefix_length,component);metadata_name[component]=0;for(size_t i=0;i<component;i++)if(!((metadata_name[i]>='a'&&metadata_name[i]<='z')||(metadata_name[i]>='A'&&metadata_name[i]<='Z')||(metadata_name[i]>='0'&&metadata_name[i]<='9')||metadata_name[i]=='-'||metadata_name[i]=='_'||(i>0&&metadata_name[i]=='.')))return fail();
  int worktrees=track(openat(git,"worktrees",DIR_FLAGS));if(worktrees<0||!directory(worktrees,1))return fail();int metadata=track(openat(worktrees,metadata_name,DIR_FLAGS));if(metadata<0||!directory(metadata,1)||!text_file(metadata,"commondir",data,sizeof(data))||strcmp(data,"../..\n"))return fail();int expected_length=snprintf(expected,sizeof(expected),"%s/.git\n",worktree);if(expected_length<0||(size_t)expected_length>=sizeof(expected)||!text_file(metadata,"gitdir",data,sizeof(data))||strcmp(data,expected))return fail();
  selected_work=work;selected_metadata=metadata;int gitfile_length=snprintf(expected_gitfile,sizeof(expected_gitfile),"%s%s\n",prefix_path,metadata_name);if(gitfile_length<0||(size_t)gitfile_length>=sizeof(expected_gitfile))return fail();memcpy(expected_backlink,expected,(size_t)expected_length+1);
 }
 int objects=track(openat(git,"objects",DIR_FLAGS));if(objects<0||!directory(objects,1))return fail();
 int object;
 if(operation){int packs=track(openat(objects,"pack",DIR_FLAGS));if(packs<0){if(errno==ENOENT)return missing();return fail();}if(!directory(packs,1))return fail();
  if(operation==1){int scan=dup(packs);if(scan<0)return fail();DIR *dir=fdopendir(scan);if(!dir){close(scan);return fail();}char names[8][41];int count=0;struct dirent *entry;int valid=1;errno=0;
   while((entry=readdir(dir))){const char *name=entry->d_name;if(strlen(name)!=49||strncmp(name,"pack-",5)||strcmp(name+45,".idx"))continue;if(count==8){valid=0;break;}for(int i=5;i<45;i++)if(!((name[i]>='0'&&name[i]<='9')||(name[i]>='a'&&name[i]<='f')))valid=0;if(!valid)break;memcpy(names[count],name+5,40);names[count++][40]=0;}
   if(errno)valid=0;closedir(dir);if(!valid)return fail();for(int i=0;i<count;i++)for(int j=i+1;j<count;j++)if(strcmp(names[i],names[j])>0){char swap[41];memcpy(swap,names[i],41);memcpy(names[i],names[j],41);memcpy(names[j],swap,41);}size_t used=0;for(int i=0;i<count;i++){memcpy(bytes+used,names[i],40);used+=40;bytes[used++]='\n';}for(int i=0;i<nfds;i++)if(!directory(fds[i],i>=root_index))return fail();if(!relationship_valid())return fail();if(write(STDOUT_FILENO,bytes,used)!=(ssize_t)used)return fail();for(int i=nfds-1;i>=0;i--)close(fds[i]);return 0;}
  char name[51];memcpy(name,"pack-",5);memcpy(name+5,oid,40);memcpy(name+45,operation==2?".pack":".idx",operation==2?6:5);object=track(openat(packs,name,O_RDONLY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC));
 }else{char prefix[3]={oid[0],oid[1],0};int fanout=track(openat(objects,prefix,DIR_FLAGS));if(fanout<0){if(errno==ENOENT)return missing();return fail();}if(!directory(fanout,1))return fail();object=track(openat(fanout,oid+2,O_RDONLY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC));}
 if(object<0){if(!operation&&errno==ENOENT)return missing();return fail();}
 struct stat before,after;if(fstat(object,&before)||!S_ISREG(before.st_mode)||before.st_uid!=getuid()||before.st_nlink!=1||(before.st_mode&0022)||before.st_size<1||(uint64_t)before.st_size>maximum)return fail();
 size_t used=0;while(used<(size_t)before.st_size){ssize_t n=read(object,bytes+used,(size_t)before.st_size-used);if(n<0&&errno==EINTR)continue;if(n<=0)return fail();used+=(size_t)n;}
 unsigned char extra;if(read(object,&extra,1)!=0||fstat(object,&after)||before.st_dev!=after.st_dev||before.st_ino!=after.st_ino||before.st_size!=after.st_size||after.st_nlink!=1||after.st_uid!=getuid()||(after.st_mode&0022))return fail();
#ifdef __APPLE__
 if(before.st_mtimespec.tv_sec!=after.st_mtimespec.tv_sec||before.st_mtimespec.tv_nsec!=after.st_mtimespec.tv_nsec||before.st_ctimespec.tv_sec!=after.st_ctimespec.tv_sec||before.st_ctimespec.tv_nsec!=after.st_ctimespec.tv_nsec)return fail();
#endif
 for(int i=0;i<nfds;i++)if(i!=nfds-1&&!directory(fds[i],i>=root_index))return fail();
 if(!relationship_valid())return fail();
 size_t sent=0;while(sent<used){ssize_t n=write(STDOUT_FILENO,bytes+sent,used-sent);if(n<0&&errno==EINTR)continue;if(n<=0)return fail();sent+=(size_t)n;}
 for(int i=nfds-1;i>=0;i--)close(fds[i]);return 0;
}

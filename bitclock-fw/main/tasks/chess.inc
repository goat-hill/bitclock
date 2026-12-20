// Autonomous chess. Signed pieces: K Q R B N P. Fixed memory, one-ply
// material heuristic. Play a subset of legal moves (no castles or en passant).
static int8_t board64[64];
static int side,ply,src,dst,quiet;
static uint32_t dice=42;
static unsigned random100(void){
 dice=dice*1664525u+1013904223u;return (dice>>16)%100;
}
static void chess_start(void){
 const int8_t back[]={3,5,4,2,1,4,5,3};
 memset(board64,0,sizeof board64);
 for(int i=0;i<8;i++){
  board64[i]=-back[i];board64[8+i]=-6;
  board64[48+i]=6;board64[56+i]=back[i];
 }
 ply=quiet=0;side=1;src=dst=-1;
}
static bool reaches(int a,int b,bool attack){
 int p=board64[a],x=b%8-a%8,y=b/8-a/8,dx=abs(x),dy=abs(y);
 if(a==b||!p)return false;
 switch(abs(p)){
 case 1:return dx<=1&&dy<=1;
 case 5:return dx*dy==2;
 case 6:{
  int d=p>0?-1:1;
  if(attack||board64[b])return dx==1&&y==d;
  return !x&&(y==d||(a/8==(p>0?6:1)&&y==2*d&&!board64[a+8*d]));
 }
 case 3:if(x&&y)return false;break;
 case 4:if(dx!=dy)return false;break;
 default:if(x&&y&&dx!=dy)return false;
 }
 int step=(x>0)-(x<0)+8*((y>0)-(y<0));
 for(int k=a+step;k!=b;k+=step)if(board64[k])return false;
 return true;
}
static bool threatened(int b,int color){
 for(int a=0;a<64;a++)if(board64[a]*color<0&&reaches(a,b,true))return true;
 return false;
}
static int king_at(int color){
 for(int i=0;i<64;i++)if(board64[i]==color)return i;
 return -1;
}
static bool chess_move(void){
 const int value[]={0,100,9,5,3,3,1};
 int best=-999,from=-1,to=-1,piece=0;
 for(int a=0;a<64;a++)if(board64[a]*side>0){
  for(int b=0;b<64;b++){
   int p=board64[a],taken=board64[b];
   if(taken*side>0||abs(taken)==1||!reaches(a,b,false))continue;
   bool promotion=abs(p)==6&&(b<8||b>=56);
   board64[b]=promotion?2*side:p;board64[a]=0;
   if(!threatened(king_at(side),side)){
    int score=100*value[abs(taken)]+(promotion?800:0)+random100();
    if(threatened(b,side))score-=80*value[abs(board64[b])];
    if(threatened(king_at(-side),-side))score+=25;
    score-=4*(abs(3-b/8)+abs(3-b%8));
    if(score>best){best=score;from=a;to=b;piece=board64[b];}
   }
   board64[b]=taken;board64[a]=p;
  }
 }
 if(from<0||quiet>=100||ply>=240)return false;
 quiet=(board64[to]||abs(board64[from])==6)?0:quiet+1;
 board64[to]=piece;board64[from]=0;side=-side;src=from;dst=to;ply++;
 return true;
}
static void chess_draw(bool start){
 if(!side)chess_start();
 else if(!start&&!chess_move())chess_start();
 memset(styled,0,DISP_BYTES);
 for(int i=0;i<64;i++){
  int x=6+i%8*20,y=8+i/8*20,p=board64[i],dark=(i%8+i/8)%2;
  if(p)face_stamp(&atlas_pieces[0][0],dark*12+(p<0?6:0)+abs(p)-1,x,y,24,20);
  else if(dark)for(int u=0;u<20;u++)for(int v=u%2;v<20;v+=2)dot(x+u,y+v,true);
  if(i==src||i==dst){
   rect(x,y,20,2,true);rect(x,y+18,20,2,true);
   rect(x,y,2,20,true);rect(x+18,y,2,20,true);
  }
 }
 label_at(176,12,"CHESS");label_at(176,34,"MOVE %d",ply?(ply+1)/2:1);
 rect(176,56,80,2,true);
 if(dst>=0)label_at(176,76,"%c%d-%c%d",'A'+src%8,8-src/8,'A'+dst%8,8-dst/8);
 label_at(176,114,side>0?"WHITE":"BLACK");label_at(176,133,"TO MOVE");
}

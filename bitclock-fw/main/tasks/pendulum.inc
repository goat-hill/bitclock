// Each swing advances on the wall clock, never on frame count.
static void oval(int x,int y,int rx,int ry,bool ink){
 for(int j=-ry;j<=ry;j++){
  int r=(int)(rx*sqrtf(1.f-(float)(j*j)/(ry*ry)));
  rect(x-r,y+j,2*r+1,1,ink);
 }
}
static void cat_clock(struct tm dt,bool synced,const char *stamp,const char *day){
 int dir=dt.tm_sec%2?1:-1;
 // Tail curls out from behind the dial. The striped tip swings on each tick.
 for(int i=0;i<=100;i++){
  float a=i*.015708f;
  int x=111+lroundf(86*sinf(a)+dir*27*(1-cosf(a)));
  int y=153-lroundf(65*(1-cosf(a)));
  oval(x,y,7,7,true);
 }
 int tip=197+dir*27;
 oval(tip,86,9,11,true);
 for(int i=0;i<3;i++)rect(tip-5-i*dir*3,96+i*7,10,2,false);
 oval(77,111,61,61,true);
 oval(43,163,22,9,true);oval(111,163,22,9,true);
 for(int s=-1;s<=1;s+=2){
  for(int j=0;j<35;j++)rect(77+s*(46-j/3)-j/2,3+j,j+1,1,true);
  for(int j=0;j<18;j++)rect(77+s*(44-j/4)-j/4,13+j,j/2+1,1,false);
 }
 oval(77,43,55,32,true);
 for(int s=-1;s<=1;s+=2){
  int x=77+s*21;
  oval(x,37,16,15,false);oval(x+dir*6,37,7,11,true);
  oval(x+dir*6-2,33,2,2,false);
  for(int j=-1;j<=1;j++)stroke_at(77+s*42,52+j*4,77+s*70,52+j*9,true);
  stroke_at(76,55,76+s*6,59,false);stroke_at(76+s*6,59,76+s*12,55,false);
 }
 for(int j=0;j<6;j++)rect(72+j,49+j,11-2*j,1,false);
 oval(77,116,47,47,false);
 for(int i=0;i<60;i++){
  float a=i*.104719755f;
  for(int r=i%5?42:36;r<=43;r++){
   int x=77+lroundf(r*sinf(a)),y=116-lroundf(r*cosf(a));
   if(i%5)dot(x,y,true);else rect(x-1,y-1,3,3,true);
  }
 }
 if(synced){
  for(int h=0;h<2;h++){
   float a=h?(dt.tm_hour+dt.tm_min/60.f)*.523598776f:dt.tm_min*.104719755f;
   for(int r=-4;r<=(h?23:33);r++)oval(77+lroundf(r*sinf(a)),116-lroundf(r*cosf(a)),h?3:1,h?3:1,true);
  }
  oval(77,116,5,5,true);oval(77,116,2,2,false);
 }
 label_at(165,14,"%s",day);rect(165,38,80,1,true);
 label_at(165,47,"%s",stamp);
}
static void paper_digit(int x,int y,int w,int h,char ch){
 int d=ch=='-'?11:ch-'0';
 if(d<0||d>11)return;
 for(int r=0;r<h;r++)for(int j=0;j<w;j++){
  int u=j*40/w;
  if(atlas_digits[d][r*64/h*5+u/8]&(128>>(u%8)))dot(x+j,y+r,true);
 }
}
static void paper_clock(struct tm dt,bool synced,const char *day,const char *co,time_t now){
 char town[24]={0};pulse_city(town,sizeof town);
 label_at(8,5,"%s",day);label_at(150,5,"%.13s",town);
 char digits[8]="----";
 if(synced)strftime(digits,sizeof digits,"%I%M",&dt);
 for(int i=0;i<4;i++)paper_digit(4+i*49+(i>=2?17:0),26,49,75,digits[i]);
 oval(110,49,5,5,true);oval(110,79,5,5,true);
 label_at(230,81,"%s",synced?(dt.tm_hour>=12?"PM":"AM"):"--");
 rect(8,110,248,2,true);rect(135,122,1,46,true);
 label_at(8,117,"CO2 / PPM");
 for(int i=0;i<5&&co[i];i++)paper_digit(6+20*i,137,20,32,co[i]);
 bool c=lv_helper_view_mode_aqi_data.celsius;
 label_at(150,117,"%s",weather_live(now)?"OUTSIDE":"FORECAST");
 char temp[12]="--";
 if(weather_valid(now)){
  int v=latest_weather.period_f;
  snprintf(temp,sizeof temp,"%d",c?(int)lroundf(fahrenheit_to_celsius(v)):v);
 }
 int i=0;
 for(;i<4&&temp[i];i++)paper_digit(148+19*i,137,19,32,temp[i]);
 oval(152+19*i,141,3,3,true);oval(152+19*i,141,1,1,false);
 label_at(158+19*i,137,"%c",c?'C':'F');
}

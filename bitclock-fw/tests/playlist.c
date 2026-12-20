#include <stdint.h>
#include <stdbool.h>
#include <assert.h>
#define LIST_TEST
static unsigned rd16(const uint8_t *p){return p[0]+256u*p[1];}
#include "../main/tasks/playlist.inc"
int main(void){
 uint8_t data[]={42,3,0,41,16,14};
 assert(list_valid(defaults,sizeof defaults));
 assert(list_valid(data,6)&&!list_valid(data,5));
 assert(list_pick(data,6,2)==42&&list_pick(data,6,3)==41);
 assert(list_pick(data,6,3602)==41&&list_pick(data,6,3603)==42);
 data[4]++;assert(!list_valid(data,6));
 data[0]=37;assert(!list_valid(data,3));
 data[0]=42;data[1]=2;assert(!list_valid(data,3));
}

import {Text} from 'react-native';
const glyphs={
home:"\ue9d2",camera:"\ue330",records:"\ue654",account:"\uf3a9",leaf:"\ueb14",activity:"\ue30c",harvest:"\ue25f",observation:"\ue725",advisor:"\ue21e",right:"\ue092",down:"\ue090",close:"\ue576",check:"\ue3d8",plus:"\uee7f",logout:"\uf08b",photo:"\uee34",eye:"\ue725",eyeOff:"\ue728",edit:"\uedaa",trash:"\uf31c",info:"\uea4f"
};
export type IconName=keyof typeof glyphs;
export function Icon({name,size=22,color='#12281F'}:{name:IconName;size?:number;color?:string}){return <Text accessible={false} style={{fontFamily:'GourDianIcons',fontSize:size,color,lineHeight:size+3,fontWeight:'normal'}}>{glyphs[name]}</Text>;}

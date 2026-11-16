import {useState} from 'react';
import {Platform,Pressable,Text,View} from 'react-native';
import DateTimePicker,{DateTimePickerAndroid} from '@react-native-community/datetimepicker';
import {C,s} from './ui';
import {localNow} from './api';
import {Icon} from './Icon';
export function DateField({label,value,onChange,withTime=false,disabled=false,optional=false}:{label:string;value:string;onChange:(value:string)=>void;withTime?:boolean;disabled?:boolean;optional?:boolean}){
 const [mode,setMode]=useState<'date'|'time'|null>(null);
 const parsed=new Date((value||localNow()).replace(' ','T')+(value.length===10?'T00:00:00':''));const selected=Number.isNaN(parsed.getTime())?new Date():parsed;
 function save(date:Date){const p=(n:number)=>String(n).padStart(2,'0');const result=`${date.getFullYear()}-${p(date.getMonth()+1)}-${p(date.getDate())}`;onChange(withTime?`${result} ${p(date.getHours())}:${p(date.getMinutes())}`:result);}
 function open(next:'date'|'time'){if(Platform.OS==='android'){DateTimePickerAndroid.open({value:selected,mode:next,is24Hour:true,onValueChange:(_event,date)=>save(date)});}else setMode(next);}
 return <View style={{marginBottom:16}}><Text style={s.label}>{label}</Text><View style={{flexDirection:'row',gap:10}}><Pressable accessibilityRole="button" accessibilityLabel={`Choose ${label} date`} disabled={disabled} onPress={()=>open('date')} style={[s.choice,{flex:1}]}><Icon name="activity" size={18} color={C.muted}/><Text style={{fontSize:14,color:C.text}}>{value?selected.toLocaleDateString():'Choose date'}</Text></Pressable>{withTime&&<Pressable accessibilityRole="button" accessibilityLabel={`Choose ${label} time`} disabled={disabled} onPress={()=>open('time')} style={s.choice}><Text style={{fontSize:14,color:C.text}}>{value?selected.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'Time'}</Text></Pressable>}</View>{mode&&<DateTimePicker value={selected} mode={mode} onValueChange={(_event,date)=>{save(date);setMode(null);}} onDismiss={()=>setMode(null)}/>}<Text style={s.hint}>{withTime?'Local date and time':'Date only'}{optional?' · optional':''}</Text>{optional&&!!value&&<Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label}`} disabled={disabled} onPress={()=>onChange('')} style={{paddingVertical:8}}><Text style={{fontSize:12,color:C.green}}>Clear date</Text></Pressable>}</View>;
}

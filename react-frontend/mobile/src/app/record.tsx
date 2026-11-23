import {useLocalSearchParams,router} from 'expo-router';
import {Image,Text,View} from 'react-native';
import {useState} from 'react';
import {useAnalysisLanguage} from '../gourdian/analysisLanguage';
import {useSession} from '../gourdian/session';
import {useRequest} from '../gourdian/useRequest';
import {api,attr,displayDate} from '../gourdian/api';
import {Badge,Button,Busy,Card,ErrorNote,Screen,s} from '../gourdian/ui';

export default function RecordDetails(){
const { kind,id,plantation }=useLocalSearchParams<{
    kind:string;
    id:string; 
    plantation:string
}>();

const valid=['classifications','observations','activities','harvests'].includes(kind||'')&&/^\d+$/.test(id||'')&&/^\d+$/.test(plantation||'');
const {language,t}=useAnalysisLanguage();
const languageQuery=kind==='classifications'?'?lang='+language:'';
const state=useRequest(valid?`plantations/${plantation}/${kind}/${id}${languageQuery}`:null);
const a=attr(state.data?.data);
const {session}=useSession();
const [imageError,setImageError]=useState(false);

if(!valid)
    return <Screen><ErrorNote text="Invalid record link."/></Screen>;
    return <Screen refresh={state.reload} 
    refreshing={state.loading}>
        <ErrorNote text={state.error} 
        retry={state.reload}/>
        {state.loading?<Busy/>:state.data?.data&&<>
        {kind==='classifications'?<>
        <Card>
            {
                imageError?<ErrorNote text="The private leaf image could not be loaded."/>:<Image accessibilityLabel="Private submitted leaf image" 
                source={{uri:`${api.defaults.baseURL}/plantations/${plantation}/classifications/${id}/image`,headers:{Authorization:`Bearer ${session?.token}`}}} 
                resizeMode="contain" onError={()=>setImageError(true)} 
                style={{width:'100%',height:240,borderRadius:6}
                }/>
            }
            <Text style={[s.h1,{marginTop:16}]}>{a.displayName||a.modelLabel}</Text>
            <Text style={[s.h1,{marginVertical:12,fontSize:30}]}>
                {(Number(a.confidenceScore)*100).toFixed(1)}%
            </Text>
            <Text style={s.muted}>{t("Model confidence", "Kumpiyansa ng modelo")}</Text>
            <View style={{marginTop:14}}>
                <Badge text={a.reviewStatus||'pending'}/>
            </View>
            <Text style={s.hint}>Classified {displayDate(a.classifiedAt)}</Text>
        </Card>
        <Card>
            <Text style={s.h2}>{t("What this result means", "Kahulugan ng resulta")}</Text>
            <Text style={s.sub}>{a.retake||a.diseaseGuidanceWithheld||a.belowThreshold?t('Uncertain result. Retake a clearer photo or request a field review.','Hindi tiyak ang resulta. Kumuha ulit ng malinaw na larawan o magpasuri sa bukid.'):t('Inspect the plant and consult reviewed guidance before taking action.','Suriin ang halaman at basahin ang nasuring gabay bago kumilos.')}</Text>
            <Text style={s.hint}>Guidance threshold: {a.reviewThreshold!=null?`${(Number(a.reviewThreshold)*100).toFixed(0)}%`:'Not provided by the server'}</Text>
            {a.reviewNotes&&<Text style={s.sub}>Owner review: {a.reviewNotes}</Text>}
        </Card>
        <Card>
        <Text style={s.h2}>{t("Recommended actions", "Mga inirerekomendang hakbang")}</Text>

        <Text style={s.sub}>
            {state.data?.guidance?.context?.message ||
            t('No recommendations are available for this result.','Walang rekomendasyon para sa resultang ito.')}
        </Text>

        {!!state.data?.guidance?.context?.diseaseAlert?.message && (
            <View accessibilityLiveRegion="polite" style={{paddingVertical: 12}}>
                <Text style={s.h2}>{t("Disease alert", "Babala sa sakit")}</Text>
                <Text style={s.sub}>{state.data.guidance.context.diseaseAlert.message}</Text>
            </View>
        )}

        {(state.data?.guidance?.data || []).map(
            (item: {
            id: string | number;
            attributes?: {
                title?: string;
                guidanceText?: string;
                sourceReference?: string;
            };
            }) => (
            <View
                key={String(item.id)}
                style={{
                marginTop: 14,
                paddingTop: 14,
                borderTopWidth: 1,
                borderTopColor: '#dce7df',
                }}
            >
                <Text style={s.h2}>
                {item.attributes?.title}
                </Text>

                <Text style={s.sub}>
                {item.attributes?.guidanceText}
                </Text>

                {!!item.attributes?.sourceReference && (
                <Text style={s.hint}>
                    {t("Source", "Sanggunian")}: {item.attributes.sourceReference}
                </Text>
                )}
            </View>
            ),
        )}

        {!!state.data?.guidance?.context?.notice && (
            <Text style={s.hint}>
            {state.data.guidance.context.notice}
            </Text>
        )}
        </Card>
        <Button title="Open maintenance advisor" secondary onPress={()=>router.push('/advisor')}/></>:
        <Card>
            <Text style={s.h2}>{kind==='observations'?'Manual observation':kind==='activities'?'Farm activity':'Harvest entry'}</Text>
            {
                Object.entries(a).filter(([key,value])=>!['createdAt','updatedAt','deletedAt'].includes(key)&&value!=null&&typeof value!=='object').map(([key,value])=><View key={key} style={{paddingVertical:10}}>
                    <Text style={s.muted}>{key.replace(/([A-Z])/g,' $1').replace(/^./,v=>v.toUpperCase())}</Text>
                    <Text style={{fontSize:15,lineHeight:23,marginTop:5}}>{String(value)}</Text></View>)}
        </Card>}
        {kind!=='classifications'&&
        <Button title="Edit record" icon="edit" secondary onPress={()=>router.push({pathname:'/record-form',params:{kind,id,plantation}})}/>}
        <Button title="Back to records" secondary onPress={()=>router.replace({pathname:'/(tabs)/records',params:{kind}})}/></>}
</Screen>;
}

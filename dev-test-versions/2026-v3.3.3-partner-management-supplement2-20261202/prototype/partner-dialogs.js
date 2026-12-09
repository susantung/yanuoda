/* W02：合作伙伴列表与售票页共用充值弹窗、账本和来源选择。 */
(() => {
  const h=React.createElement,{useState,useRef}=React;
  const {Modal,Descriptions,Input,DatePicker,Select,Button,Alert,Space,ConfigProvider,App}=antd;
  const model=window.SupplementLongtermRecharge,pay=window.SupplementRepaymentModel,core=window.SupplementMigration;
  const money=n=>(n/100).toFixed(2),fixture=window.paymentFixture;
  const dateLocale={lang:{locale:'zh_CN',placeholder:'请选择日期',rangePlaceholder:['开始日期','结束日期'],today:'今天',yearFormat:'YYYY年',monthFormat:'M月',fieldDateFormat:'YYYY-MM-DD',cellDateFormat:'D',cellMonthFormat:'M月',cellYearFormat:'YYYY年',previousMonth:'上个月',nextMonth:'下个月',previousYear:'上一年',nextYear:'下一年',monthBeforeYear:false},timePickerLocale:{placeholder:'请选择时间'}};
  const locale=window.SupplementWindowLocale||{dateLocale,locale:{locale:'zh-cn',DatePicker:dateLocale,Pagination:{items_per_page:'条/页',prev_page:'上一页',next_page:'下一页'},Empty:{description:'暂无数据'}}};
  function Dialog({target,onClose}){window.IntegratedPayment?.read();
    const first=pay.candidates(fixture)[0]?.code,initial=pay.resourceState(fixture,first);
    const [form,setForm]=useState({date:dayjs().format('YYYY-MM-DD'),amount:'',income:'0.00',payer:'',note:'',code:first,cash:'',resourceId:initial.defaultId,signature:initial.signature});
    const [picking,setPicking]=useState(false),[source,setSource]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
    const request=useRef('W02-'+Date.now()+'-'+Math.random()),lock=useRef(false),{message}=App.useApp();
    const set=(key,value)=>{setForm(f=>({...f,[key]:value}));setError('')};
    const amount=pay.money(form.amount),income=pay.money(form.income),total=amount===null||income===null?null:amount+income,cash=pay.money(form.cash),state=pay.resourceState(fixture,form.code),resource=state.options.find(r=>r.id===form.resourceId);
    const mismatch=form.code==='UNCLAIMED'&&source&&total!==Math.round(source.amount*100);
    const invalid=total===null||total<=0||!/^\d{4}-\d{2}-\d{2}$/.test(form.date||'')||!Number.isFinite(Date.parse(form.date))||dayjs(form.date).isAfter(dayjs(),'day')||mismatch||(form.code==='UNCLAIMED'&&(!source||form.date<source.repaymentTime.slice(0,10)))||(form.code==='CASH'&&(cash===null||cash<total))||(form.code!=='UNCLAIMED'&&(state.error||state.signature!==form.signature))||(['SCAN_PAY','BANK_CARD'].includes(form.code)&&(!resource||!String(pay.terminal(resource)||'').trim()));
    const choose=code=>{const s=pay.resourceState(fixture,code);setSource(null);setForm(f=>({...f,code,sourceIds:[],total:undefined,resourceId:s.defaultId,signature:s.signature,cash:''}));setError('')};
    const field=(label,key,control,full=false)=>h('div',{className:'w06-field'+(full?' w06-full':''),key},h('label',{htmlFor:'w02-'+key},label+'：'),h('div',{className:'w06-control'},control));
    const input=(key,placeholder,suffix)=>h(Input,{id:'w02-'+key,value:form[key],placeholder,suffix,inputMode:suffix?'decimal':undefined,onChange:e=>set(key,e.target.value)});
    const save=()=>{if(lock.current)return;lock.current=true;setBusy(true);try{model.commit({accountNo:target.accountNo,expectedTarget:core.signature(target),form,fixture,requestId:request.current});onClose();message.success('充值成功，账户、记录、流水和报表已更新')}catch(e){setError(e.message)}finally{lock.current=false;setBusy(false)}};
    return h(React.Fragment,null,h(Modal,{open:true,title:'合作伙伴充值',width:940,centered:true,maskClosable:false,className:'w06-modal w02-modal',onCancel:onClose,footer:h('div',{className:'w06-footer'},h('div',null,'本次收款合计：',h('strong',null,total===null?'—':money(total)),' 元'),h(Space,null,h(Button,{onClick:onClose,disabled:busy},'取消充值'),h(Button,{type:'primary',loading:busy,disabled:!!invalid,onClick:save},'确认充值')))},
      h(Descriptions,{bordered:true,size:'small',column:2,items:[['合作类型',target.type],['合作伙伴',target.name],...(target.type==='临时客户'?[]:[['联系人',target.contact],['联系电话',target.phone]]),['对接负责人',target.owner],['账户类型',target.payType],['充值账号',target.accountNo],['当前'+(target.payType==='挂帐'?'挂帐金额':'预付款余额'),((target.payType==='挂帐'?target.creditAmount:target.prepayBalance)||0).toFixed(2)+' 元']].map(([label,children],key)=>({key,label,children}))}),
      h('div',{className:'w06-form'},field('* 支付日期','date',h(DatePicker,{id:'w02-date',value:form.date?dayjs(form.date):null,locale:locale.dateLocale,format:'YYYY-MM-DD',disabledDate:d=>d.isAfter(dayjs(),'day'),onChange:d=>set('date',d?.format('YYYY-MM-DD')||'')})),field('客户／付款人','payer',input('payer','选填')),
        field('* 充值金额','amount',input('amount','请输入充值金额','元')),field('计入其他收入','income',input('income','0.00','元')),
        field('备注说明','note',h(Input.TextArea,{id:'w02-note',value:form.note,maxLength:500,showCount:true,autoSize:{minRows:2,maxRows:3},placeholder:'选填，最多500字',onChange:e=>set('note',e.target.value)}),true)),
      h('section',{className:'w06-payment'},h('div',{className:'w06-payments'},pay.candidates(fixture).map(p=>h(Button,{key:p.code,type:form.code===p.code?'primary':'default',onClick:()=>choose(p.code)},p.name)),h(Button,{type:form.code==='UNCLAIMED'?'primary':'default',onClick:()=>setPicking(true)},'待认领账户')),
        form.code==='UNCLAIMED'&&source&&h('div',{className:'w02-source'},
          h('div',{className:'w02-source-head'},h('div',{className:'w02-source-record'},h('span',null,'充值记录单号'),h('strong',{title:source.recordNo},source.recordNo)),h(Button,{type:'link',onClick:()=>setPicking(true)},'重新选择')),
          h('div',{className:'w02-source-details'},h('div',null,h('span',null,'来源金额'),h('strong',{className:'w02-source-amount'},source.amount.toFixed(2),h('small',null,' 元'))),h('div',null,h('span',null,'原支付方式'),h('b',null,source.paymentMethod)),h('div',null,h('span',null,'柜台号／POS编号'),h('b',null,source.terminalNo||'—'))),
          h('p',{className:'w02-source-note'},'整笔使用，充值金额与其他收入合计须等于来源金额。其他收入归公司，不进入客户账户。')),
        form.code==='CASH'&&h('div',{className:'w06-dynamic'},field('* 现金实收','cash',input('cash','请输入现金实收金额','元')),h('div',{className:'w06-change'},'现金找零：',h('strong',null,cash!==null&&total!==null&&cash>=total?money(cash-total):'—'),' 元')),
        ['SCAN_PAY','BANK_CARD'].includes(form.code)&&h('div',{className:'w06-dynamic'},field('* 收款资源','resource',h(Select,{id:'w02-resource',value:form.resourceId,disabled:state.fixed,showSearch:true,optionFilterProp:'label',options:state.options.map(r=>({label:r.name,value:r.id})),onChange:v=>set('resourceId',v)})),field(form.code==='SCAN_PAY'?'柜台编码':'POS编号','terminal',h(Input,{readOnly:true,value:resource?pay.terminal(resource):'—'})))),
      mismatch&&h(Alert,{type:'error',showIcon:true,message:'充值金额与其他收入合计必须等于本笔待认领款 '+source.amount.toFixed(2)+' 元'}),error&&h(Alert,{type:'error',showIcon:true,message:error})),
      picking&&h(window.SupplementUnclaimedPicker,{purpose:'longterm',selected:source?[source.recordNo]:[],dateLocale:locale.dateLocale,onCancel:()=>setPicking(false),onSelect:items=>{const r=items[0];setSource(r);setForm(f=>{const entered=String(f.amount??'').trim()!==''||Number(f.income)>0;return {...f,code:'UNCLAIMED',sourceIds:[r.recordNo],total:r.amount.toFixed(2),amount:entered?f.amount:r.amount.toFixed(2),income:entered?f.income:'0.00',cash:'',resourceId:undefined,signature:undefined}});setError('');setPicking(false)}}));
  }
  const host=document.createElement('div');document.body.appendChild(host);
  const root=ReactDOM.createRoot(host);
window.PartnerLongtermDialog=Dialog;})();
(()=>{const h=React.createElement,{useState,useRef}=React,{App:AntApp,Modal,Descriptions,Input,DatePicker,Select,Button,Alert,Space}=antd;const core=window.SupplementUnclaimed,payModel=window.SupplementRepaymentModel,fmt=n=>(n/100).toFixed(2),dateLocale={lang:{locale:'zh_CN',today:'今天',now:'此刻',ok:'确定',clear:'清除',yearFormat:'YYYY年',monthFormat:'M月',shortWeekDays:['日','一','二','三','四','五','六'],shortMonths:['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月']}};
  function DepositDialog({saved,onCancel,onComplete}){
    const fixture=window.paymentFixture,{message}=AntApp.useApp(),lock=useRef(false);
    const token=useRef('deposit-'+Date.now()+'-'+Math.random().toString(36).slice(2));
    const [form,setForm]=useState(()=>{const code=payModel.candidates(fixture)[0]?.code,state=payModel.resourceState(fixture,code);return{date:dayjs().format('YYYY-MM-DD'),total:'',cash:'',owner:undefined,payer:'',note:'',code,resourceId:state.defaultId,signature:state.signature}});
    const [error,setError]=useState(''),[busy,setBusy]=useState(false);
    const set=(key,value)=>{setForm(f=>({...f,[key]:value}));setError('')};
    const state=payModel.resourceState(fixture,form.code),resource=state.options.find(r=>r.id===form.resourceId),total=payModel.money(form.total),cash=payModel.money(form.cash);
    const invalid=total===null||total<=0||!/^\d{4}-\d{2}-\d{2}$/.test(form.date||'')||!Number.isFinite(Date.parse(form.date))||dayjs(form.date).isAfter(dayjs(),'day')||state.error||state.signature!==form.signature||(form.code==='CASH'&&(cash===null||cash<total))||(['SCAN_PAY','BANK_CARD'].includes(form.code)&&(!resource||!String(payModel.terminal(resource)||'').trim()));
    const selectCode=code=>{const next=payModel.resourceState(fixture,code);setForm(f=>({...f,code,resourceId:next.defaultId,signature:next.signature,cash:''}));setError('')};
    const submit=()=>{if(lock.current)return;lock.current=true;setBusy(true);try{const record=core.deposit({accountNo:saved.partner.accountNo,form,fixture,requestId:token.current});onComplete(record);message.success('充值成功，已增加待认领预付款余额')}catch(e){setError(e.message)}finally{lock.current=false;setBusy(false)}};
    const field=(label,id,control,required=false,full=false)=>h('div',{className:'w06-field'+(full?' w06-full':''),key:id},h('label',{htmlFor:id},required&&h('i',null,'* '),label+'：'),h('div',{className:'w06-control'},control));
    const amount=(id,key,placeholder)=>h(Input,{id,value:form[key],inputMode:'decimal',placeholder,suffix:'元',onChange:e=>set(key,e.target.value)});
    return h(Modal,{open:true,title:'待认领客户充值',width:940,centered:true,maskClosable:false,onCancel,keyboard:!busy,closable:!busy,className:'w06-modal w03-modal',footer:h('div',{className:'w06-footer'},h('div',null,'本次收款合计：',h('strong',null,total===null?'—':fmt(total)),' 元'),h(Space,null,h(Button,{onClick:onCancel,disabled:busy},'取消'),h(Button,{type:'primary',onClick:submit,loading:busy,disabled:!!invalid},'确认充值')))},
      h(Descriptions,{bordered:true,size:'small',column:2,items:[{key:1,label:'合作类型',children:saved.partner.type},{key:2,label:'合作伙伴名称',children:saved.partner.name},{key:3,label:'账户号',children:saved.partner.accountNo},{key:4,label:'账户类型',children:'预付款'},{key:5,label:'当前预付款余额',span:2,children:Number(saved.prepay.balance).toFixed(2)+' 元'}]}),
      h('div',{className:'w06-form'},
        field('支付日期','unclaimedDate',h(DatePicker,{id:'unclaimedDate',value:form.date?dayjs(form.date):null,locale:dateLocale,format:'YYYY-MM-DD',disabledDate:d=>d.isAfter(dayjs(),'day'),onChange:d=>set('date',d?d.format('YYYY-MM-DD'):'')}),true),
        field('对接负责人','unclaimedOwner',h(Select,{id:'unclaimedOwner',allowClear:true,showSearch:true,optionFilterProp:'label',value:form.owner,placeholder:'选填，按姓名或手机号搜索',options:['张敏 13800000011','李晨 13800000012'].map(v=>({label:v,value:v})),onChange:v=>set('owner',v)})),
        field('客户／付款人','unclaimedPayer',h(Input,{id:'unclaimedPayer',value:form.payer,maxLength:100,placeholder:'选填',onChange:e=>set('payer',e.target.value)})),
        field('充值金额','unclaimedTotal',amount('unclaimedTotal','total','请输入充值金额'),true),
        field('备注说明','unclaimedNote',h(Input.TextArea,{id:'unclaimedNote',value:form.note,maxLength:500,showCount:true,autoSize:{minRows:2,maxRows:3},placeholder:'选填，最多500字',onChange:e=>set('note',e.target.value)}),false,true)),
      h('section',{className:'w06-payment'},h('div',{className:'w06-payments'},payModel.candidates(fixture).map(p=>h(Button,{key:p.code,type:form.code===p.code?'primary':'default','aria-pressed':form.code===p.code,onClick:()=>selectCode(p.code)},p.name))),
        !payModel.candidates(fixture).length&&h(Alert,{type:'error',showIcon:true,message:'当前无可用充值支付方式，请联系管理员配置'}),
        form.code==='CASH'&&h('div',{className:'w06-dynamic'},field('现金实收','unclaimedCash',amount('unclaimedCash','cash','请输入现金实收金额'),true),h('div',{className:'w06-change'},'现金找零：',h('strong',null,cash!==null&&total!==null&&cash>=total?fmt(cash-total):'—'),' 元')),
        ['SCAN_PAY','BANK_CARD'].includes(form.code)&&h('div',{className:'w06-dynamic'},field('收款资源','unclaimedResource',h(Select,{id:'unclaimedResource',value:form.resourceId,disabled:state.fixed,showSearch:true,optionFilterProp:'label',placeholder:'请选择有效绑定资源',options:state.options.map(r=>({label:r.name,value:r.id})),onChange:id=>set('resourceId',id)}),true),field(form.code==='SCAN_PAY'?'柜台编码':'POS编号','unclaimedTerminal',h(Input,{id:'unclaimedTerminal',readOnly:true,value:resource?payModel.terminal(resource):'—'}))),
        ['SCAN_PAY','BANK_CARD'].includes(form.code)&&state.error&&h(Alert,{type:'error',showIcon:true,message:state.error})),
      error&&h(Alert,{className:'w06-error',type:'error',showIcon:true,message:error}));
  }
window.PartnerUnclaimedDialog=DepositDialog;})();
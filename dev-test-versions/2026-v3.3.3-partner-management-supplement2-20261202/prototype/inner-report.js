/* 内导销售报表：沿开单业务日归属，保留原交易分项；不读取伙伴资金流水再次累计。 */
(()=>{'use strict';
const payments=[['cash','现金'],['alipay','支付宝'],['wechat','微信'],['card','银行卡'],['prepay','预付款'],['sign','签单'],['aggregate','聚合支付'],['credit','挂账'],['scan','扫码付']];
const metrics=[['openingCount','开单数'],['openingAmount','开单金额'],['supplementCount','押金补收数'],['supplementAmount','押金补收金额'],['refundCount','押金退款数'],['refundAmount','押金退款金额'],['cancelCount','退单数'],['cancelAmount','退单金额'],['received','实收金额']];
const round=n=>Math.round((Number(n)||0)*100)/100;
const keys=[...metrics.map(m=>m[0]),...payments.map(p=>p[0])];
const empty=()=>Object.fromEntries(keys.map(k=>[k,0]));
const add=(target,source)=>{keys.forEach(k=>target[k]=round(target[k]+source[k]));return target};
function build(orders,products,range){
 const groups=new Map(),totals=empty();
 for(const o of orders){
  const date=String(o.start||'').slice(0,10);
  if(!['已结算','已退款'].includes(o.status)||!date||(range?.[0]&&date<range[0])||(range?.[1]&&date>range[1]))continue;
  const p=products.find(p=>p.id===o.product);if(!p)continue;
  const visitorType=o.kind==='team'?'团队':'散客',productType=p.timed?'计时产品':'固定产品';
  const id=JSON.stringify([visitorType,productType,p.id,p.price]);
  const row=groups.get(id)||{id,rowKind:'detail',visitorType,productType,product:p.name,price:p.price,...empty()};
  const amount=empty(),deposit=round(o.deposit),cancelled=o.status==='已退款';
  amount.openingCount=1;amount.openingAmount=deposit;
  if(o.supplement>0){amount.supplementCount=1;amount.supplementAmount=round(o.supplement)}
  if(cancelled){amount.cancelCount=1;amount.cancelAmount=-deposit}
  else if(o.refund>0){amount.refundCount=1;amount.refundAmount=-round(o.refund)}
  amount.received=round(amount.openingAmount+amount.supplementAmount+amount.refundAmount+amount.cancelAmount);
  if(payments.some(p=>p[0]===o.openingPay))amount[o.openingPay]=round(amount[o.openingPay]+deposit+amount.cancelAmount);
  if(amount.supplementAmount&&payments.some(p=>p[0]===o.suppPay))amount[o.suppPay]=round(amount[o.suppPay]+amount.supplementAmount);
  const refundPay=o.refundPay||o.openingPay;
  if(amount.refundAmount&&payments.some(p=>p[0]===refundPay))amount[refundPay]=round(amount[refundPay]+amount.refundAmount);
  add(row,amount);groups.set(id,row);add(totals,amount);
 }
 const rows=[];
 for(const visitorType of ['散客','团队']){
  const details=[...groups.values()].filter(r=>r.visitorType===visitorType);if(!details.length)continue;
  const visitorStart=rows.length,visitorTotal=empty();
  for(const productType of ['固定产品','计时产品']){
   const list=details.filter(r=>r.productType===productType);if(!list.length)continue;
   const productStart=rows.length,productTotal=empty();
   list.forEach(r=>{rows.push({...r});add(productTotal,r);add(visitorTotal,r)});
   rows.push({id:visitorType+'-'+productType+'-subtotal',rowKind:'productSubtotal',visitorType,productType,product:'产品小计',...productTotal});
   rows[productStart].productSpan=list.length+1;
  }
  rows.push({id:visitorType+'-subtotal',rowKind:'visitorSubtotal',visitorType,product:visitorType+'小计',...visitorTotal});
  rows[visitorStart].visitorSpan=rows.length-visitorStart;
 }
 if(rows.length)rows.push({id:'total',rowKind:'total',product:'总计',...totals});
 return{rows,totals,payments,metrics};
}
window.InnerGuideReportModel={build,payments,metrics};
window.InnerGuideReport=function({orders,products,businessDay,operator,dateLocale,icon}){
 const h=React.createElement,{Button,DatePicker,Table,Empty}=antd;
 const initial=()=>[dayjs(businessDay),dayjs(businessDay)];
 const [query,setQuery]=React.useState(initial),[range,setRange]=React.useState(initial);
 const dates=range?.map(d=>d.format('YYYY-MM-DD'))||[];
 const result=build(orders,products,dates),number=n=>String(round(n));
 const numeric=[...metrics.map(([key,label])=>({title:label,dataIndex:key,render:number})),{title:'支付方式',align:'center',children:payments.map(([key,label])=>({title:label==='挂帐'?'挂账':label,dataIndex:key,render:number}))}];
 const columns=[{title:'游客类型',dataIndex:'visitorType',onCell:r=>r.rowKind==='total'?{colSpan:0}:{rowSpan:r.visitorSpan||0}},
  {title:'产品类型',dataIndex:'productType',onCell:r=>['total','visitorSubtotal'].includes(r.rowKind)?{colSpan:0}:{rowSpan:r.productSpan||0}},
  {title:'产品名称',dataIndex:'product',onCell:r=>({colSpan:['total','visitorSubtotal'].includes(r.rowKind)?0:r.rowKind==='productSubtotal'?2:1})},
  {title:'产品价格',dataIndex:'price',onCell:r=>({colSpan:r.rowKind==='detail'?1:0})},...numeric];
 // 汇总标题占据前四列；游客小计保留左侧已合并的游客类型列。
 columns[0].render=(value,r)=>r.rowKind==='total'?'总计':value;
 columns[0].onCell=r=>r.rowKind==='total'?{colSpan:4}:{rowSpan:r.visitorSpan||0};
 columns[1].render=(value,r)=>r.rowKind==='visitorSubtotal'?r.product:value;
 columns[1].onCell=r=>r.rowKind==='total'?{colSpan:0}:r.rowKind==='visitorSubtotal'?{colSpan:3}:{rowSpan:r.productSpan||0};
 const dated=[{align:'left',title:'开始日期 '+(dates[0]||'-')+' 结束日期 '+(dates[1]||'-'),children:columns}];
 const allColumns=[{title:'内导报表统计',children:dated}];
 async function exportReport(){
  const lines=[['内导报表统计'],['开始日期',dates[0]||'-','结束日期',dates[1]||'-'],['游客类型','产品类型','产品名称','产品价格',...metrics.map(m=>m[1]),...payments.map(p=>p[1])],...result.rows.map(r=>[r.visitorType||'',r.productType||'',r.product||'',r.price??'',...keys.map(k=>r[k])])];
  const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const cells=lines.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{let n=j+1,col='';while(n){n--;col=String.fromCharCode(65+n%26)+col;n=Math.floor(n/26)}const ref=col+(i+1);return typeof v==='number'?'<c r="'+ref+'"><v>'+v+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>'}).join('')+'</row>').join('');
  const zip=new JSZip();
  zip.file('[Content_Types].xml','<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
  zip.file('_rels/.rels','<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  zip.file('xl/workbook.xml','<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="内导报表统计" sheetId="1" r:id="rId1"/></sheets></workbook>');
  zip.file('xl/_rels/workbook.xml.rels','<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
  zip.file('xl/worksheets/sheet1.xml','<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+cells+'</sheetData></worksheet>');
  const blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='内导报表统计_'+(dates[0]||'全部')+'_'+(dates[1]||'全部')+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return h('div',{className:'inner-sales-report'},
  h('div',{className:'inner-report-query'},h('div',{className:'field'},h('label',null,'销售日期：'),h(DatePicker.RangePicker,{locale:dateLocale,value:query,allowClear:false,format:'YYYY-MM-DD',onChange:setQuery,placeholder:['开始日期','结束日期']})),h('div',{className:'query-actions'},h(Button,{type:'primary',icon:icon('search'),onClick:()=>setRange(query)},'查询'),h(Button,{icon:icon('reload'),onClick:()=>{setQuery(initial());setRange(initial())}},'重置'))),
  h('div',{className:'inner-report-toolbar'},h(Button,{type:'primary',onClick:exportReport},'导出')),
  h(Table,{className:'inner-report-table',columns:allColumns,dataSource:result.rows,rowKey:'id',bordered:true,size:'small',pagination:false,locale:{emptyText:h(Empty,{image:Empty.PRESENTED_IMAGE_SIMPLE,description:'暂无数据'})},rowClassName:r=>'inner-report-'+r.rowKind,footer:()=>h('div',{className:'inner-report-signature'},'制单人：'+operator+' 打印时间：'+dayjs().format('YYYY-MM-DD HH:mm'))}));
};
})();

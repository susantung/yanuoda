(function(){'use strict';
const h=React.createElement,{useState,useMemo,useEffect,useRef}=React;
const {ConfigProvider,App:AntApp,Menu,Button,Form,Row,Col,DatePicker,Select,Input,Table,Modal,Tag,Space,Tooltip,Breadcrumb,Radio,Dropdown,Avatar,Tabs,Empty}=antd;
const I=window.icons;dayjs.locale('zh-cn');
const today=dayjs().format('YYYY-MM-DD'),yesterday=dayjs().subtract(1,'day').format('YYYY-MM-DD');
const trips=['单程','往返','联程'];
// 演示票的渠道取自配置原型共用的13条既定映射，生成后作为该票的快照。
const configuredChannels=window.CABLE_DATA.records;
const groups=window.CABLE_DATA.groups.map(g=>[g,configuredChannels.filter(r=>r.group===g).map(r=>r.name)]);
const scenicLeaves=[];
function collectScenicLeaves(nodes){for(const n of nodes){if(n.children?.length)collectScenicLeaves(n.children);else scenicLeaves.push(n.value.split('/'));}}
collectScenicLeaves(window.CABLE_DATA.tree);
function channelSource(g,l,index=0){const r=configuredChannels.find(r=>r.group===g&&r.name===l);if(!r)throw new Error('演示渠道未配置：'+g+' / '+l);const candidates=scenicLeaves.filter(labels=>r.sources.some(source=>labels.join('/')===source||labels.join('/').startsWith(source+'/')));if(!candidates.length)throw new Error('演示渠道没有来源：'+l);const path=candidates[index%candidates.length];return {mappingId:r.id,path,online:path.includes('线上渠道')||path.includes('票口扫码')||path.includes('自营-线上')};}
// 演示单价只由一级渠道、票程和生效日期匹配，不按票型、名称或随机数生成。
const priceChangeDay=dayjs().startOf('month').format('YYYY-MM-DD');
const oldPeriodEnd=dayjs(priceChangeDay).subtract(1,'day').format('YYYY-MM-DD');
const oldEffective=dayjs(priceChangeDay).subtract(1,'month').date(15).format('YYYY-MM-DD');
const currentPrices={'散客渠道':[39.2,58.8,58.8],'国内团渠道':[34.2,53.8,53.8],'研学渠道':[27.2,46.8,46.8],'特定渠道':[39.2,58.8,58.8]};
const pricePeriods=groups.flatMap(([g])=>[
 {g,start:'2020-01-01',end:oldPeriodEnd,prices:g==='散客渠道'?[36,55,55]:currentPrices[g]},
 {g,start:priceChangeDay,end:'2099-12-31',prices:currentPrices[g]}
]);
function findPrice(g,trip,date){const matches=pricePeriods.filter(p=>p.g===g&&date>=p.start&&date<=p.end);if(matches.length!==1)throw new Error('演示价格段缺失或重叠');return {price:matches[0].prices[trip],start:matches[0].start,end:matches[0].end};}
const fixtures=[];
// 仅为模拟编号：沿用现有订单号格式及票号编码字符集，不调用真实发号服务。
function demoTicketNumber(i){const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';let n=1800000000000000000n+BigInt(i),code='';while(n>0n){code=alphabet[Number(n%32n)]+code;n/=32n;}return code.padStart(13,'2');}
function ticket(i,name,id,g,l,trip,gross,opts={}){
 const ticketNo=opts.ticketNo||demoTicketNumber(i),sell=opts.sell??gross+48,free=sell===0&&!ticketNo.includes('-CT'),source=free?null:(opts.source||channelSource(g,l)),online=free?false:(opts.online??source.online),travelDate=opts.travelDate||opts.effective||today,effective=online?(opts.effective||today):travelDate;
 const pricing=free?{price:0,start:'',end:''}:findPrice(g,trip,effective);
 const team=source?.path[0]==='团队'?'团队':'散客';
 fixtures.push({key:'ticket-'+i,order:'DD'+dayjs(opts.sale||(online?dayjs(effective).subtract(3,'day').format('YYYY-MM-DD'):effective)).format('YYMMDD')+'091500'+String(1+Math.floor(i/3)+(team==='团队'?200:0)+(online?400:0)).padStart(3,'0')+'001s',ticketNo,coupon:'DEMO-Q'+String(80000+i),name,id,g,l,trip,price:pricing.price,priceStart:pricing.start,priceEnd:pricing.end,gross,
 sale:opts.sale||(online?dayjs(effective).subtract(3,'day').format('YYYY-MM-DD'):effective)+' 09:15:00',
 check:opts.check===null?'':opts.check||effective+' 10:20:00',effective,travelDate,online,
 refund:opts.refund||'',refundType:opts.refundType||'正常退票',afterSale:opts.refund?'LYAS'+String(1800000000000000000n+BigInt(i)):'',team,
 scenic:source?source.path.slice(0,3):['散客','现场渠道','票口散客'],scenicPath:source?source.path:[],channelMappingId:source?.mappingId||'',free,sell});
}
let serial=0;
const longProductName='门+缆车联程+观海秋千+玻璃+漂流+拓展+扁带+雨林动物+黎苗换装+时空【雨林漂流大玩家】(迎宾)';
for(let i=0;i<2;i++)ticket(++serial,longProductName,'DEMO-LONG-NAME','散客渠道','票口散',2,120,{refund:i===0?today+' 15:20:00':'',refundType:'强制退票'});

const audiences=['成人','学生','老人','家庭','亲子','团体'];
const activities=['雨林门票','雨林门票＋玻璃桥','雨林门票＋观海秋千','雨林门票＋丛林体验','雨林门票＋黎苗换装','雨林门票＋空中滑索'];
for(let gi=0;gi<groups.length;gi++){
 const [g,seconds]=groups[gi];
 for(let li=0;li<seconds.length;li++){
  for(let variant=0;variant<6;variant++){
   const trip=variant%3;
   const label=activities[variant]+'＋缆车'+trips[trip]+'（'+audiences[(gi+li+variant)%audiences.length]+'票）';
   const id='DEMO-T-'+gi+'-'+li+'-'+variant;
   for(let n=0;n<4+((gi+li+variant)%4);n++){
    const source=channelSource(g,seconds[li],variant+n),online=source.online;
    const refunded=n===1&&variant===0||n===2&&variant===3;
    const checked=online||n!==2;
    ticket(++serial,label,id,g,seconds[li],trip,trip===0?80:120,{online,source,check:checked?undefined:null,
      refund:refunded?today+' 15:20:00':'',refundType:checked?'强制退票':'正常退票'});
   }
  }
 }
}
// 唯一一组按价格段分行的案例：同一ID和名称，旧区间36元，新区间39.2元。
const periodName='门票＋缆车单程（价格区间示例）';
const crossRefundDay=dayjs().date()>1?yesterday:today;
for(let i=0;i<3;i++)ticket(++serial,periodName,'DEMO-PERIOD','散客渠道','票口散',0,80,{effective:oldEffective,refund:i===0?crossRefundDay+' 13:30:00':'',refundType:'强制退票'});
for(let i=0;i<3;i++)ticket(++serial,periodName,'DEMO-PERIOD','散客渠道','票口散',0,80);
// 默认当天即可核对负数：以前生效、今天退款；退款沿用原生效价格。
for(let i=0;i<2;i++)ticket(++serial,'雨林门票＋缆车单程（跨日退票示例）','DEMO-NEGATIVE-DAY','散客渠道','票口散',0,80,{effective:yesterday,check:i===0?null:undefined,refund:today+' 14:10:00',refundType:i===0?'正常退票':'强制退票'});
ticket(++serial,'雨林门票＋缆车单程（跨月退票示例）','DEMO-NEGATIVE-MONTH','散客渠道','票口散',0,80,{effective:oldEffective,refund:today+' 14:20:00',refundType:'强制退票'});
// 少量同名异ID、同ID异名示例，价格仍统一由当前价格段决定。
const sharedName='门票＋缆车往返（同名示例）';
ticket(++serial,sharedName,'DEMO-SAME-A','特定渠道','OTA平台',1,120,{online:true});
ticket(++serial,sharedName,'DEMO-SAME-B','特定渠道','OTA平台',1,120,{online:true});
ticket(++serial,'雨林套票＋缆车往返（原名称）','DEMO-RENAMED','特定渠道','OTA平台',1,120,{online:true});
ticket(++serial,'雨林套票＋缆车往返（新名称）','DEMO-RENAMED','特定渠道','OTA平台',1,120,{online:true});
// 今天下单、窗口选明天游玩：默认查今天不纳入，查明天计3张，且不要求检票。
for(let i=0;i<3;i++)ticket(++serial,'雨林门票＋缆车单程（下单与游玩日期不同）','DEMO-TRAVEL-DATE','散客渠道','票口散',0,80,{sale:today+' 09:15:00',travelDate:dayjs().add(1,'day').format('YYYY-MM-DD'),check:null});
// 价格为0且票号含-CT的仍归原渠道；含-CT@序号也命中，不依赖票名。
for(let i=0;i<3;i++)ticket(++serial,'门票＋缆车往返（0元-CT票示例）','DEMO-ZERO-CT','散客渠道','票口散',1,0,{sell:0,ticketNo:i===0?'589VECJ2YSJ22-CT@3':i===1?'589VECJ2YSJ22-CT@4':demoTicketNumber(serial)+'-CT@5',refund:i===0?today+' 14:30:00':'',refundType:'强制退票'});
for(let i=0;i<16;i++)ticket(++serial,i<8?'缆车免费票':'公益免票＋缆车（子票）','DEMO-FREE-'+(i<8?'A':'B'),'','',i%3,0,{sell:0,refund:i%7===0?today+' 16:00:00':'',refundType:'强制退票'});
const money=v=>Number(v||0).toFixed(2);
const defaultQuery=()=>({dates:[dayjs(),dayjs()],category:'全部',g:'',l:'',name:'',trip:'全部'});
function quantities(items,q){return trips.map((_,t)=>{const a=items.filter(x=>x.trip===t);let sales=0,refunds=0,amount=0,gross=0;for(const x of a){if(inRange(x.effective,q)){sales++;amount+=x.price;gross+=x.gross}if(x.refund&&inRange(x.refund,q)){refunds++;amount-=x.price;gross-=x.gross}}return {sales,refunds,actual:sales-refunds,amount,gross};});}
function inRange(v,q){return !!v&&v.slice(0,10)>=q.dates[0].format('YYYY-MM-DD')&&v.slice(0,10)<=q.dates[1].format('YYYY-MM-DD');}
function relevant(x,q){return(inRange(x.effective,q)||inRange(x.refund,q))&&(q.category==='全部'||(q.category==='免费票')===x.free)&&(q.category==='免费票'||((!q.g||x.g.includes(q.g))&&(!q.l||x.l.includes(q.l))))&&(!q.name||x.name.includes(q.name))&&(q.trip==='全部'||trips[x.trip]===q.trip);}
function record(key,label,level,items,q,children){const nums=quantities(items,q),income=nums.reduce((s,x)=>s+x.gross,0),company=nums.reduce((s,x)=>s+x.amount,0);return {key,label,level,items,nums,income,company,scenic:income-company,...(children?.length?{children}:{})};}
function leaves(items,q,prefix){const map=new Map;for(const x of items){const k=[x.id,x.name,x.trip,x.price].join('|');if(!map.has(k))map.set(k,[]);map.get(k).push(x)}return [...map.values()].map((a,i)=>record(prefix+'-ticket-'+i,a[0].name,'leaf',a,q));}
function build(items,q){const out=[];for(const [g,ls] of groups){const a=items.filter(x=>!x.free&&x.g===g);if(!a.length)continue;const kids=ls.map((l,i)=>{const b=a.filter(x=>x.l===l);return b.length?record('sec-'+g+i,l,'secondary',b,q,leaves(b,q,'sec-'+g+i)):null}).filter(Boolean);out.push(record('pri-'+g,g,'primary',a,q,kids))}const free=items.filter(x=>x.free);if(free.length)out.push(record('free','免费票','primary',free,q,leaves(free,q,'free')));return out;}
function flat(rows){return rows.flatMap(x=>[x,...flat(x.children||[])]);}
function xml(v){return String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));}
function workbookStyles(){
 const borders='<Borders>'+['Bottom','Left','Right','Top'].map(p=>'<Border ss:Position="'+p+'" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>').join('')+'</Borders>';
 const style=(id,extra='',parent='Default')=>'<Style ss:ID="'+id+'"'+(id==='Default'?' ss:Name="Normal"':' ss:Parent="'+parent+'"')+'>'+extra+'</Style>';
 const font=(color='#262626',bold=false,size=10.5)=>'<Font ss:FontName="Microsoft YaHei" ss:Size="'+size+'" ss:Color="'+color+'"'+(bold?' ss:Bold="1"':'')+'/>';
 let styles=style('Default','<Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>'+font()+borders)+style('Title',font('#000000',false,15))+style('Dates','<Alignment ss:Horizontal="Left" ss:Vertical="Center"/>')+style('Header',font('#FFFFFF')+'<Interior ss:Color="#0B93D9" ss:Pattern="Solid"/>')+style('Footer','<Alignment ss:Horizontal="Right" ss:Vertical="Center"/>')+style('Total','<Interior ss:Color="#66CCCC" ss:Pattern="Solid"/>');
 for(const [id,indent,bold] of [['Primary',0,true],['Secondary',1,true],['Product',2,false],['FreeProduct',1,false]])styles+=style(id,'<Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:WrapText="1" ss:Indent="'+indent+'"/>'+font('#262626',bold));
 for(const prefix of ['Body','Group','Total'])for(const kind of ['Count','Money','Link']){
  const parent=prefix==='Total'?'Total':'Default';
  const color=kind==='Link'?'#1677FF':'#262626';
  styles+=style(prefix+kind,font(color,prefix==='Group')+(kind==='Money'?'<NumberFormat ss:Format="0.00"/>':''),parent);
  styles+=style(prefix+kind+'Negative',font('#CF1322',prefix==='Group')+(kind==='Money'?'<NumberFormat ss:Format="0.00"/>':''),parent);
 }
 return styles;
}
function summaryWorkbook(rows,query,printedAt,printedBy='西瓜'){
 const styles=workbookStyles();
 const cell=(v,styleId='Default',attrs='')=>'<Cell ss:StyleID="'+styleId+'"'+attrs+'><Data ss:Type="'+(typeof v==='number'?'Number':'String')+'">'+xml(v)+'</Data></Cell>';
 const columns=[262.5,...Array.from({length:3},()=>[75,86.25,86.25,75,82.5]).flat(),116.25,116.25,116.25].map(w=>'<Column ss:AutoFitWidth="0" ss:Width="'+w+'"/>').join('');
 const all=flat(rows);
 let lines='<Row ss:Height="36">'+cell('缆车分渠道结算明细表','Title',' ss:MergeAcross="18"')+'</Row><Row ss:Height="27">'+cell('开始日期 '+query.dates[0].format('YYYY-MM-DD')+' 结束日期 '+query.dates[1].format('YYYY-MM-DD'),'Dates',' ss:MergeAcross="18"')+'</Row>';
 lines+='<Row ss:Height="30">'+cell('缆车渠道/产品名称','Header',' ss:MergeDown="1"')+trips.map(t=>cell(t,'Header',' ss:MergeAcross="4"')).join('')+['索道收入总金额','索道公司分成金额','景区分成金额'].map(t=>cell(t,'Header',' ss:MergeDown="1"')).join('')+'</Row>';
 lines+='<Row ss:Height="30">'+trips.flatMap(()=>['结算单价','生效售票数','生效退票数','实际票数','金额']).map((t,i)=>cell(t,'Header',i===0?' ss:Index="2"':'')).join('')+'</Row>';
 for(const r of all){
  const prefix=r.level==='total'?'Total':['primary','secondary'].includes(r.level)?'Group':'Body';
  const nameStyle=r.level==='total'?'Total':r.level==='primary'?'Primary':r.level==='secondary'?'Secondary':r.items[0]?.free?'FreeProduct':'Product';
  const lineCount=Math.max(1,Math.ceil([...r.label].reduce((n,c)=>n+(/[^\x00-\xff]/.test(c)?2:1),0)/42));
  lines+='<Row ss:AutoFitHeight="0" ss:Height="'+Math.max(24,lineCount*16+8)+'">'+cell(r.label,nameStyle);
  const numberCell=(v,kind)=>cell(v,prefix+kind+(typeof v==='number'&&v<0?'Negative':''));
  r.nums.forEach((n,t)=>{lines+=numberCell(r.level==='leaf'&&r.items[0].trip===t?r.items[0].price:'—','Money')+numberCell(n.sales,n.sales>0?'Link':'Count')+numberCell(n.refunds,n.refunds>0?'Link':'Count')+numberCell(n.actual,'Count')+numberCell(n.amount,'Money');});
  lines+=[r.income,r.company,r.scenic].map(v=>numberCell(v,'Money')).join('')+'</Row>';
 }
 lines+='<Row ss:Height="28">'+cell('制单人：'+printedBy+'　打印时间：'+printedAt,'Footer',' ss:MergeAcross="18"')+'</Row>';
 return '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" xmlns:x="urn:schemas-microsoft-com:office:excel"><Styles>'+styles+'</Styles><Worksheet ss:Name="缆车分渠道结算明细表"><Table ss:ExpandedColumnCount="19" ss:ExpandedRowCount="'+(all.length+5)+'">'+columns+lines+'</Table><WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel"><PageSetup><Layout x:Orientation="Landscape"/></PageSetup><Print><FitWidth>1</FitWidth><FitHeight>0</FitHeight></Print><Selected/><DoNotDisplayGridlines/></WorksheetOptions></Worksheet></Workbook>';
}
function downloadWorkbook(name,data){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:'application/vnd.ms-excel'}));a.href=url;a.download=name+'.xls';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function detailWorkbook(fields,rows,options){
 const cell=(v,styleId='Default',attrs='')=>'<Cell ss:StyleID="'+styleId+'"'+attrs+'><Data ss:Type="'+(typeof v==='number'?'Number':'String')+'">'+xml(v)+'</Data></Cell>';
 const merge=' ss:MergeAcross="'+(fields.length-1)+'"';
 const conditions=[...options.scopeFields,...Object.entries(options.filters||{}).filter(([,v])=>v).map(([k,v])=>[({order:'订单号',ticketNo:'票号',name:'票名',afterSale:'售后单号',refundType:'退票类型'})[k],v])].map(([k,v])=>k+'：'+v).join('　');
 const widths=fields.map(([k,,w])=>'<Column ss:AutoFitWidth="0" ss:Width="'+w*.75+'"/>').join('');
 let lines='<Row ss:Height="32">'+cell(options.title+' · '+options.trip,'Title',merge)+'</Row><Row ss:Height="26">'+cell('统计日期：'+options.dates.map(d=>d.format('YYYY-MM-DD')).join(' 至 '),'Dates',merge)+'</Row>';
 if(conditions)lines+='<Row ss:Height="'+Math.max(26,Math.ceil(conditions.length/90)*16+10)+'">'+cell(conditions,'DetailText',merge)+'</Row>';
 lines+='<Row ss:Height="30">'+fields.map(([,label])=>cell(label,'Header')).join('')+'</Row>';
 for(const r of rows){const nameLines=Math.max(1,Math.ceil([...r.name].reduce((n,c)=>n+(/[^\x00-\xff]/.test(c)?2:1),0)/42));lines+='<Row ss:AutoFitHeight="0" ss:Height="'+Math.max(26,nameLines*16+8)+'">'+fields.map(([k])=>cell(r[k]??'',k==='name'?'DetailText':['sell','price'].includes(k)?'BodyMoney'+(r[k]<0?'Negative':''):'Default')).join('')+'</Row>';}
 lines+='<Row ss:Height="28">'+cell('共 '+rows.length+' 条　制单人：西瓜　打印时间：'+options.printedAt,'Footer',merge)+'</Row>';
 const styles=workbookStyles()+'<Style ss:ID="DetailText" ss:Parent="Default"><Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:WrapText="1"/></Style>';
 return '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" xmlns:x="urn:schemas-microsoft-com:office:excel"><Styles>'+styles+'</Styles><Worksheet ss:Name="'+xml(options.title)+'"><Table ss:ExpandedColumnCount="'+fields.length+'" ss:ExpandedRowCount="'+(rows.length+(conditions?5:4))+'">'+widths+lines+'</Table><WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel"><PageSetup><Layout x:Orientation="Landscape"/></PageSetup><Print><FitWidth>1</FitWidth><FitHeight>0</FitHeight></Print><DoNotDisplayGridlines/></WorksheetOptions></Worksheet></Workbook>';
}

const detailFields=[['order','订单号',190],['ticketNo','票号',145],['name','票名',320],['team','团散类型',80],['g','缆车一级渠道',125],['l','缆车二级渠道',125],['s1','景区一级渠道',125],['s2','景区二级渠道',125],['s3','景区三级渠道',125],['tripName','票程',65],['sell','售卖单价',90],['price','结算单价',90],['statisticTime','统计日期',100],['sale','下单时间',165],['check','首次检票时间',165],['refundType','退票类型',100],['afterSale','售后单号',220],['refund','退款成功时间',165]];
function ReportHorizontalScrollbar(){
 const barRef=useRef(null),[geometry,setGeometry]=useState(null);
 useEffect(()=>{const body=document.querySelector('.reportSummary .ant-table-body');if(!body)return;const table=body.querySelector('table');
 const sync=()=>{const b=barRef.current;if(b&&Math.abs(b.scrollLeft-body.scrollLeft)>1)b.scrollLeft=body.scrollLeft;};
 const measure=()=>{const r=body.getBoundingClientRect(),left=Math.max(0,r.left),width=Math.min(r.right,document.documentElement.clientWidth)-left;const next={left,width,fullWidth:body.scrollWidth,visible:body.scrollWidth>body.clientWidth+1&&width>0&&r.top<window.innerHeight&&r.bottom>0};setGeometry(old=>old&&Object.keys(next).every(k=>old[k]===next[k])?old:next);};
 const resize=new ResizeObserver(measure);resize.observe(body);if(table)resize.observe(table);body.addEventListener('scroll',sync);window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true);measure();
 return()=>{resize.disconnect();body.removeEventListener('scroll',sync);window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true);};},[]);
 useEffect(()=>{const body=document.querySelector('.reportSummary .ant-table-body');if(body&&barRef.current)barRef.current.scrollLeft=body.scrollLeft;},[geometry]);
 return h('div',{ref:barRef,className:'reportHorizontalScrollbar','aria-label':'报表横向滚动条',style:{display:geometry?.visible?'block':'none',left:geometry?.left||0,width:geometry?.width||0},onScroll:e=>{const body=document.querySelector('.reportSummary .ant-table-body');if(body&&Math.abs(body.scrollLeft-e.currentTarget.scrollLeft)>1)body.scrollLeft=e.currentTarget.scrollLeft;}},h('div',{style:{width:geometry?.fullWidth||0,height:1}}));
}
function App(){const [collapsed,setCollapsed]=useState(false),[openKeys,setOpenKeys]=useState(['reference-7']),[tabOpen,setTabOpen]=useState(true);const [reportPrintedAt,setReportPrintedAt]=useState(()=>dayjs().format('YYYY-MM-DD HH:mm'));const [form]=Form.useForm(),[detailForm]=Form.useForm();const [query,setQuery]=useState(defaultQuery),[category,setCategory]=useState('全部'),[opened,setOpened]=useState(null),[detailFilter,setDetailFilter]=useState({}),[page,setPage]=useState(1);const [expanded,setExpanded]=useState(['pri-散客渠道','pri-国内团渠道','pri-研学渠道','pri-特定渠道',...groups.flatMap(([g,ls])=>ls.map((_,i)=>'sec-'+g+i)),'free']);
const matched=useMemo(()=>fixtures.filter(x=>relevant(x,query)),[query]);const tree=useMemo(()=>build(matched,query),[matched,query]);const total=record('total','总计','total',matched,query);const rows=[...tree,...(tree.length?[total]:[])];
useEffect(()=>{const menu=document.querySelector('.menuContent');if(collapsed){if(menu)menu.scrollTop=0;return;}const selected=menu?.querySelector('.ant-menu-item-selected');if(menu&&selected)menu.scrollTop=Math.max(0,selected.offsetTop-menu.clientHeight+selected.offsetHeight+12);},[collapsed,tabOpen]);
const close=()=>setOpened(null);
function open(r,t,metric){detailForm.resetFields();setDetailFilter({});setPage(1);setOpened({r,t,metric});}
// 方案中的弹窗入口直接打开对应演示状态，仍可关闭并继续操作主表。
useEffect(()=>{const demo=new URLSearchParams(window.location.search).get('demo');if(demo==='sale'||demo==='refund'){const r=tree.find(x=>x.label==='散客渠道');if(r)open(r,0,demo==='refund'?'refunds':'sales');}},[]);
const detailRows=useMemo(()=>{if(!opened)return[];return opened.r.items.filter(x=>x.trip===opened.t&&inRange(opened.metric==='sales'?x.effective:x.refund,query)).map(x=>({...x,s1:x.scenic[0],s2:x.scenic[1],s3:x.scenic[2],tripName:trips[x.trip],statisticTime:(opened.metric==='sales'?(x.online?x.check:x.travelDate):x.refund).slice(0,10)})).filter(x=>['order','ticketNo','afterSale'].every(k=>!detailFilter[k]||x[k]===detailFilter[k])&&(!detailFilter.name||x.name.includes(detailFilter.name))&&(!detailFilter.refundType||x.refundType===detailFilter.refundType));},[opened,query,detailFilter]);
const cols=[{title:'缆车渠道/产品名称',dataIndex:'label',align:'left',fixed:'left',width:350,render:(v,r)=>h(Tooltip,{title:r.level==='leaf'?v:null},h('span',{className:'reportNameCell'},v))},...trips.map((title,t)=>({title,children:[{title:'结算单价',width:100,align:'center',render:(_,r)=>r.level==='leaf'&&r.items[0].trip===t?h(Tooltip,{title:r.items[0].free?'免费票结算单价为0':'价格生效区间：'+r.items[0].priceStart+' 至 '+r.items[0].priceEnd},money(r.items[0].price)):'—'},...['sales','refunds','actual'].map((metric,i)=>({title:['生效售票数','生效退票数','实际票数'][i],width:i===2?100:115,align:'center',render:(_,r)=>{const n=r.nums[t][metric];return metric!=='actual'&&n>0?h(Button,{type:'link',className:'countLink',onClick:()=>open(r,t,metric)},n):h('span',{className:n<0?'negative':''},n)}})),{title:'金额',width:110,align:'center',render:(_,r)=>h('span',{className:r.nums[t].amount<0?'negative':''},money(r.nums[t].amount))}]})),...[['income','索道收入总金额'],['company','索道公司分成金额'],['scenic','景区分成金额']].map(([k,title])=>({title,width:155,align:'center',render:(_,r)=>h('span',{className:r[k]<0?'negative':''},money(r[k]))}))];
const scopeFields=opened?(()=>{const r=opened.r,a=r.items[0];if(r.level==='total')return [['汇总层级','总计（当前筛选结果）']];if(r.level==='primary')return [[r.key==='free'?'统计分类':'缆车一级渠道',r.label]];const fields=a.free?[['统计分类','免费票']]:[['缆车一级渠道',a.g],['缆车二级渠道',a.l]];if(r.level==='leaf')fields.push(['票名',r.label]);return fields;})():[];
const isRefund=opened?.metric==='refunds';const df=detailFields.filter(([k])=>isRefund||!['refundType','afterSale','refund'].includes(k));const dc=df.map(([k,title,width])=>({title,dataIndex:k,width:k==='name'?undefined:width,className:k==='name'?'reportProductNameCell':undefined,align:'center',render:v=>['sell','price'].includes(k)?money(v):(v||'—')}));
function mainExport(){downloadWorkbook('缆车分渠道结算明细表-演示',summaryWorkbook(rows,query,reportPrintedAt));}
const opt=a=>a.map(value=>({value,label:value}));
function filterField(label,name,node,span=8){return h(Col,{xs:24,md:12,xl:span},h(Form.Item,{label,name},node));}
const menuItems=[{key:'home',icon:h(I.HomeOutlined),label:'首页'},{key:'basic',icon:h(I.ProductOutlined),label:'基础信息',children:[{key:'scenic',label:'景区信息'}]},{key:'config',icon:h(I.SettingOutlined),label:'配置中心',children:[{key:'config-other',label:'基础配置'}]},{key:'staff',icon:h(I.UserOutlined),label:'员工管理'},{key:'ticket',icon:h(I.AuditOutlined),label:'票务中心',children:[{key:'base',label:'基础票管理'},{key:'combine',label:'组合票管理'},{key:'suite',label:'套票管理'},{key:'channel',label:'渠道管理'},{key:'cable',label:'缆车渠道配置'},{key:'booking-rule',label:'预订规则'},{key:'consume-rule',label:'消费规则'},{key:'refund-rule',label:'退改规则'},{key:'ticket-type',label:'票型种类'},{key:'price-type',label:'价格类型'},{key:'activity-label',label:'活动标签'},{key:'product-label',label:'产品标签'}]},...[[I.TransactionOutlined,'订单中心'],[I.GoldOutlined,'售后中心'],[I.TeamOutlined,'团队管理'],[I.RestOutlined,'冲红管理'],[I.ClusterOutlined,'内导管理'],[I.DeploymentUnitOutlined,'分销管理'],[I.MessageOutlined,'短信管理'],[I.PieChartOutlined,'报表中心'],[I.DatabaseOutlined,'数据中心']].map(([icon,label],n)=>({key:'reference-'+n,icon:h(icon),label,children:label==='报表中心'?['销售统计','收银对账统计','收银对账统计(明细)','财务收入对账统计(每日报表)','财务收入对账统计','缆车分渠道结算明细表'].map((name,i)=>({key:i===5?'report':'report-reference-'+i,label:name})):[]}))];
const tabMenu={items:[{key:'refresh',label:'刷新'},{key:'close',label:'关闭'},{key:'others',label:'关闭其他'},{key:'all',label:'全部关闭'}],onClick:({key})=>{if(key==='close'||key==='all')setTabOpen(false);if(key==='refresh'){setReportPrintedAt(dayjs().format('YYYY-MM-DD HH:mm'));}}};
return h('div',{className:'layoutContainer'},
h('header',{className:'headerContainer'},h('div',{className:'leftHeader'},h('img',{className:'sysLogo',src:'../缆车渠道配置/assets/q2-logo.png',alt:''}),h('span',{className:'sysTitle'},'程程票'),h(Dropdown,{menu:{items:[{key:'scenic-current',label:'呀诺达景区'}]},trigger:['click']},h('span',{className:'scenic'},'呀诺达景区',h(I.DownOutlined,{style:{fontSize:10,marginLeft:4}})))),
h('div',{className:'rightHeader'},h(Space,{size:8},h(Button,{type:'primary',className:'saleWindowButton'},'售票窗口'),h(Tooltip,{title:'读卡器未连接'},h('img',{className:'readerLink',src:'../缆车渠道配置/assets/q2-reader-disconnected.png',alt:'读卡器未连接'})),h(Tooltip,{title:'重新连接读卡器'},h('button',{type:'button',className:'refreshReader','aria-label':'重新连接读卡器'},h('img',{className:'refreshReaderImage',src:'../缆车渠道配置/assets/q2-reader-refresh.png',alt:''}))),h(Dropdown,{menu:{items:[{key:'current-user',label:'西瓜'}]},trigger:['click']},h('span',{className:'infoDisplay',role:'button',tabIndex:0,'aria-label':'用户菜单'},h(Avatar,{size:32,src:'../缆车渠道配置/assets/q2-user-avatar.png'}),h('span',{className:'infoDisplayName'},'西瓜')))))),
h('div',{className:'layoutContent'},
h('aside',{className:'siderContainer'+(collapsed?' is-collapsed':'')},h('div',{className:'menuContent'},h(Menu,{className:'navigationMenu',mode:'inline',inlineIndent:20,inlineCollapsed:collapsed,selectedKeys:tabOpen?['report']:[],openKeys:collapsed?undefined:openKeys,onOpenChange:keys=>{if(!collapsed)setOpenKeys(keys)},items:menuItems,onClick:({key})=>{if(key==='report'){setTabOpen(true);setOpenKeys(prev=>prev.includes('reference-7')?prev:[...prev,'reference-7'])}if(key==='cable')window.location.href='../缆车渠道配置/index.html';if(key==='home')setTabOpen(false)}})),h('div',{className:'siderFooter'},h(Button,{type:'text',className:'siderCollapse','aria-label':collapsed?'展开侧栏':'折叠侧栏',icon:h(collapsed?I.MenuUnfoldOutlined:I.MenuFoldOutlined),onClick:()=>setCollapsed(v=>!v)}))),
h('main',{className:'reportLayoutMain',style:{flex:1,minWidth:0,display:'flex',flexDirection:'column'}},h('div',{className:'keepAliveTabs'},h(Dropdown,{menu:tabMenu,trigger:['contextMenu']},h('div',null,h(Tabs,{type:'editable-card',hideAdd:true,activeKey:tabOpen?'report':'home',onChange:key=>setTabOpen(key==='report'),tabBarStyle:{height:32},onEdit:()=>setTabOpen(false),tabBarExtraContent:h(Button,{type:'text',className:'clearTabs',icon:h(I.CloseSquareOutlined),'aria-label':'清空页签',onClick:()=>setTabOpen(false)},'清空页签'),items:[{key:'home',label:'首页',closable:false},...(tabOpen?[{key:'report',label:'缆车分渠道结算明细表',closable:true,closeIcon:h(I.CloseCircleOutlined,{style:{fontSize:14,color:'#1677ff'}})}]:[])]})))),
h('div',{className:'breadcrumb'},h(Breadcrumb,{items:[{title:h('span',null,h(I.HomeOutlined,{className:'homeIcon'}),'程程票')},...(tabOpen?[{title:'报表中心'},{title:'缆车分渠道结算明细表'}]:[])]})),!tabOpen?h('div',{className:'tabEmpty'},h(Empty,{description:'请从左侧菜单打开页面'})):null,
h('section',{className:'reportPage',style:tabOpen?undefined:{display:'none'}},
h('div',{className:'reportSectionTab'},h('span',null,'分渠道结算统计'),h(Tag,{style:{marginLeft:12,fontWeight:400}},'演示数据')),
h(Form,{form,layout:'horizontal',className:'reportFilters',initialValues:defaultQuery(),onFinish:v=>{setReportPrintedAt(dayjs().format('YYYY-MM-DD HH:mm'));setQuery({...v,g:(v.g||'').trim(),l:(v.l||'').trim(),name:(v.name||'').trim()})}},h(Row,{gutter:24},filterField('统计日期','dates',h(DatePicker.RangePicker,{allowClear:false,style:{width:'100%'}})),filterField('统计分类','category',h(Radio.Group,{options:opt(['全部','渠道票','免费票']),onChange:e=>setCategory(e.target.value)})),filterField('票程','trip',h(Radio.Group,{options:opt(['全部',...trips])})),filterField('缆车一级渠道','g',h(Input,{placeholder:'请输入缆车一级渠道名称',allowClear:true,disabled:category==='免费票'})),filterField('缆车二级渠道','l',h(Input,{placeholder:'请输入缆车二级渠道名称',allowClear:true,disabled:category==='免费票'})),filterField('组合票名称','name',h(Input,{placeholder:'请输入组合票名称',allowClear:true}))),h('div',{style:{textAlign:'right',paddingBottom:18}},h(Space,null,h(Button,{htmlType:'submit',type:'primary'},'查询'),h(Button,{onClick:()=>{form.resetFields();setCategory('全部');setReportPrintedAt(dayjs().format('YYYY-MM-DD HH:mm'));setQuery(defaultQuery())}},'重置')))),
h('div',{className:'reportActions'},h(Space.Compact,{className:'reportExpandActions'},h(Button,{size:'small',onClick:()=>setExpanded(flat(tree).filter(x=>x.children).map(x=>x.key))},'全部展开'),h(Button,{size:'small',onClick:()=>setExpanded([])},'全部收起')),h(Button,{type:'primary',onClick:mainExport,disabled:!tree.length},'汇总导出')),
h(Table,{className:'reportSummary',sticky:{offsetHeader:0},dataSource:rows,columns:[{title:'缆车分渠道结算明细表',onHeaderCell:()=>({className:'reportTitleHeader'}),children:[{title:'开始日期 '+query.dates[0].format('YYYY-MM-DD')+' 结束日期 '+query.dates[1].format('YYYY-MM-DD'),onHeaderCell:()=>({className:'reportDateHeader'}),children:cols}]}],rowClassName:r=>'row-'+r.level,bordered:true,size:'middle',pagination:false,scroll:{x:2500},expandable:{expandedRowKeys:expanded,onExpandedRowsChange:setExpanded,indentSize:20},locale:{emptyText:'暂无符合条件的数据'}}),h(ReportHorizontalScrollbar),h('div',{className:'reportPrintInfo'},h('span',null,'制单人：西瓜'),h('span',null,'打印时间：'+reportPrintedAt))))),
h(Modal,{className:isRefund?'reportRefundModal':'reportSaleModal',open:!!opened,onCancel:close,footer:null,width:'94vw',style:{top:28},destroyOnClose:true,title:opened?h('div',{className:'detailTitle'},h('span',null,isRefund?'生效退票明细':'生效售票明细'),h(Tag,{color:'blue',style:{margin:0,fontWeight:400}},trips[opened.t]),h('div',{className:'detailDates'},h(I.CalendarOutlined),h('span',null,'统计日期：'),h('strong',null,query.dates.map(x=>x.format('YYYY-MM-DD')).join(' 至 ')))):'票明细'},opened?h(React.Fragment,null,h('div',{className:'detailSummary'},...scopeFields.map(([label,value])=>h('div',{key:label,className:'detailScope'+(label==='票名'?' scopeProduct':'')},h('span',{className:'detailMetaLabel'},label+'：'),h('span',{className:'detailScopeName'},value)))),h(Form,{form:detailForm,className:'detailFilters',layout:'horizontal',onFinish:v=>{setDetailFilter(v);setPage(1)}},h('div',{className:'detailFilterRow'+(isRefund?' isRefund':'')},...[["order","订单号"],["ticketNo","票号"],["name","票名"],...(isRefund?[["afterSale","售后单号"],["refundType","退票类型"]]:[])].map(([name,label])=>h('div',{key:name,className:'detailFilterField field-'+name},h(Form.Item,{label,name},name==='refundType'?h(Select,{placeholder:'全部',allowClear:true,options:opt(['正常退票','强制退票'])}):h(Input,{placeholder:'请输入'+label,allowClear:true})))),h('div',{className:'detailFilterButtons'},h(Space,null,h(Button,{htmlType:'submit',type:'primary'},'查询'),h(Button,{onClick:()=>{detailForm.resetFields();setDetailFilter({});setPage(1)}},'重置'),h(Button,{className:'detailExportButton',onClick:()=>downloadWorkbook(isRefund?'生效退票明细-演示':'生效售票明细-演示',detailWorkbook(df,detailRows,{title:isRefund?'生效退票明细':'生效售票明细',trip:trips[opened.t],dates:query.dates,scopeFields,filters:detailFilter,printedAt:reportPrintedAt}))},'明细导出'))))),h(Table,{className:'reportDetailTable',dataSource:detailRows,columns:dc,size:'small',bordered:true,tableLayout:'fixed',scroll:{x:df.reduce((s,x)=>s+x[2],0)},pagination:{current:page,pageSize:10,showSizeChanger:false,showTotal:n=>'共 '+n+' 条',onChange:setPage},locale:{emptyText:'暂无符合条件的票明细'}})):null));}
ReactDOM.createRoot(document.getElementById('root')).render(h(ConfigProvider,{theme:{token:{colorPrimary:'#1677ff',borderRadius:4,fontSize:14}}},h(AntApp,null,h(App))));
})();

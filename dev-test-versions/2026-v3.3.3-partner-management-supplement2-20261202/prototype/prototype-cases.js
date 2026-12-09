/* 可继续操作的本地用例。每笔使用同一业务模型入账；已操作用例不会因刷新复原。 */
(()=>{'use strict';
const key='prototype-case-catalog-20261210-v1',saved=localStorage.getItem(key);
if(saved){window.PrototypeCases=JSON.parse(saved);return}
const store=window.InnerPartnerStore,model=window.SupplementRepaymentModel,core=window.SupplementMigration;
if(!store||!window.paymentFixture)throw Error('用例依赖未加载完整');
store.initialize({orders:[],ledger:[]});
const now=new Date(),day=core.stamp(now).slice(0,10),time=day+' 09:00:00',registry={day,orders:{},tickets:{}};
const catalog=core.catalog();
for(const [no,name,payType] of [['CPPDEMO2026121001','用例旅行社（挂帐）','挂帐'],['CPPDEMO2026121002','用例旅行社（预付款）','预付款']]){
 if(!catalog.some(p=>p.accountNo===no))catalog.push({key:no,type:'企业',name,accountNo:no,payType,contact:'用例联系人',phone:'13800000003',owner:'张敏 13800000011',ownerId:'EMP10011',status:'enabled',creditAmount:0,prepayBalance:0,creditLimit:5000,creditLimitEnabled:true,prepayLimitEnabled:true,updatedAt:time});
}
localStorage.setItem(core.catalogKey,JSON.stringify(catalog));
const fixture=window.paymentFixture,cash=model.resourceState(fixture,'CASH');
const target=catalog.find(p=>p.accountNo==='CPPDEMO2026121002');
if(!window.SupplementLongtermRecharge.entries().some(r=>r.requestId==='demo-prepay-opening-20261210'))window.SupplementLongtermRecharge.commit({accountNo:target.accountNo,expectedTarget:core.signature(target),fixture,requestId:'demo-prepay-opening-20261210',now,form:{amount:'3000',income:'0',cash:'3000',date:day,code:'CASH',signature:cash.signature,note:'用例预付款入款'}});
function ticket(label,{amount=360,refund=0,temporary=true,prepay=false}={}){
 const requestId='DEMO-TICKET-20261210-'+label;let o=window.IntegratedSales.read().find(o=>o.requestId===requestId);
 if(!o){const no=prepay?'CPPDEMO2026121002':'CPPDEMO2026121001',p=catalog.find(p=>p.accountNo===no);window.IntegratedSales.commit({requestId,playDate:day,partner:temporary?{temporary:true,name:'用例·'+label,owner:'张敏 13800000011'}:{temporary:false,name:p.name,account:p.accountNo,owner:p.owner},paymentCode:prepay?'PREPAY':'ON_ACCOUNT',paymentName:prepay?'预付款':'挂帐',quantity:amount/20,amount,items:[{id:'demo-ticket-20',name:'用例门票',price:20,qty:amount/20}]});o=window.IntegratedSales.read().find(o=>o.requestId===requestId)}
 if(refund&&!o.afterSales.some(a=>a.requestId===requestId+'-refund'))window.IntegratedSales.refund({orderId:o.id,ticketIds:o.tickets.slice(0,refund/20).map(t=>t.id),requestId:requestId+'-refund',reason:'其他',note:'用例部分退款'});
 registry.tickets[label]=o.id;return o.id;
}
ticket('门票待退款');ticket('门票部分退款',{refund:60});ticket('混合回款',{amount:100});ticket('混合迁移',{refund:60});ticket('长期挂帐消费',{temporary:false,amount:100});ticket('长期预付款消费',{temporary:false,prepay:true,amount:100});
const unclaimed=window.SupplementUnclaimed.read();
if(unclaimed&&!unclaimed.receipts?.some(r=>r.requestId==='demo-unclaimed-20261210'))window.SupplementUnclaimed.deposit({accountNo:unclaimed.partner.accountNo,fixture,requestId:'demo-unclaimed-20261210',now,form:{total:'500',cash:'500',date:day,code:'CASH',signature:cash.signature,note:'用例待认领入款'}});
localStorage.setItem(key,JSON.stringify(registry));window.PrototypeCases=registry;
})();

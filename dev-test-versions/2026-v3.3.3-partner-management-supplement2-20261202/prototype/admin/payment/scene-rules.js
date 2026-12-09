/* 已确认的六场景。仅本地配置审阅；不连接售票用例账本。 */
(()=>{'use strict';
const names={retail:'散客售票',team:'团队售票',partnerSale:'长期合作伙伴售票/内导',partner:'合作伙伴充值/回款',innerRetail:'散客内导售票',innerTeam:'团队内导售票'};
const ordinary=['CASH','SCAN_PAY','BANK_CARD','WECHAT','ALIPAY'];
function allowed(code){if(ordinary.includes(code))return ['retail','team','partner','innerRetail','innerTeam'];if(code==='AGGREGATE_PAY')return ['retail','team','innerRetail','innerTeam'];if(code==='ON_ACCOUNT')return ['retail','team','partnerSale','innerRetail'];if(code==='PREPAY')return ['retail','team','partnerSale','innerRetail','innerTeam'];if(code==='CREDIT_SIGN')return ['team','innerTeam'];return[]}
function normalize(row,{initial=false}={}){const legal=allowed(row.code),scenes=[...new Set((row.scenes||[]).flatMap(s=>s==='innerGuide'?['innerRetail']:[s]))].filter(s=>legal.includes(s));return {...row,allowedScenes:legal,scenes:initial&&['ON_ACCOUNT','PREPAY'].includes(row.code)?scenes.filter(s=>!['retail','innerRetail'].includes(s)):scenes}}
function missing(rows){return Object.entries(names).filter(([scene])=>!rows.some(p=>p.on&&p.scenes.includes(scene)&&(scene!=='innerRetail'||[...ordinary,'AGGREGATE_PAY'].includes(p.code)))).map(([,label])=>label)}
window.InnerPaymentAdminScenes={names,allowed,normalize,missing};
})();

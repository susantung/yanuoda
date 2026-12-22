(function(root,factory){const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.CablewayChannelModel=model;})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
// 原型以value模拟节点ID；正式实现必须使用真实ID，不能按路径字符串包含关系匹配。
function flatten(tree){
 const nodes=[],byId=new Map();
 function visit(items,parent=null,labels=[]){for(const item of items){const id=item.id??item.value??item.key;const children=item.children||[];const node={path:id,title:item.title,labels:[...labels,item.title],depth:labels.length+1,parent,children:children.map(x=>x.id??x.value??x.key)};nodes.push(node);byId.set(id,node);visit(children,id,node.labels);}}
 visit(tree);return {nodes,byId};
}
function snapshot(tree,selected){
 const {nodes}=flatten(tree),chosen=new Set(selected),inherited=new Set(),states=new Map();
 for(const n of nodes)if(chosen.has(n.path)||inherited.has(n.parent))inherited.add(n.path);
 for(let i=nodes.length-1;i>=0;i--){const n=nodes[i];let full=!n.children.length&&inherited.has(n.path),partial=false;if(n.children.length){full=true;for(const id of n.children){const s=states.get(id);if(s!=='full')full=false;if(s)partial=true;}}if(full||partial)states.set(n.path,full?'full':'partial');}
 return nodes.filter(n=>states.has(n.path)).map(n=>({...n,state:states.get(n.path)}));
}
function prepareView(snapshot){
 const full=new Set(snapshot.filter(n=>n.state==='full').map(n=>n.path));
 return {displaySummary:snapshot.filter(n=>n.state==='full'&&!full.has(n.parent)),leafSourceIds:snapshot.filter(n=>n.state==='full'&&!n.children.length).map(n=>n.path)};
}
function leafAssignments(mappings){
 const index=new Map();for(const r of mappings){for(const n of r.channelSnapshot||[]){if(n.state!=='full'||n.children.length)continue;let owners=index.get(n.path);if(!owners)index.set(n.path,owners=new Map());owners.set(r.id,r);}}return index;
}
function ancestorIds(node,byId){
 const ids=[],seen=new Set();let current=node;
 while(current){if(seen.has(current.path))return null;seen.add(current.path);ids.push(current.path);if(current.parent==null)return ids.reverse();current=byId.get(current.parent);}
 return null;
}
function sameIds(a,b){return !!a&&!!b&&a.length===b.length&&a.every((id,i)=>id===b[i]);}
function matchCurrentTree(tree,selectedId,mappings){
 // 每次校验使用调用方本次取得的树和映射；保存时的父级全选标识不作为通过依据。
 const {byId}=flatten(tree),selected=byId.get(selectedId);if(!selected)return {status:'invalid',reason:'所选渠道不存在，请重新选择渠道。',missing:[],leaves:[]};
 const leaves=[],scope=new Set(),stack=[selected];while(stack.length){const n=stack.pop();scope.add(n.path);if(!n.children.length)leaves.push(n);else for(let i=n.children.length-1;i>=0;i--)stack.push(byId.get(n.children[i]));}
 // 同ID并不证明仍在原分支。对照保存时与本次的完整祖先ID链，亦检查原范围中已移出/删除的明细。
 // 只核对与本次选择有关的明细，不因其他独立分支变化阻断当前范围。
 const changed=new Map();
 for(const row of mappings){
  const oldNodes=new Map((row.channelSnapshot||[]).map(n=>[n.path,n]));
  for(const old of oldNodes.values()){
   const oldPath=ancestorIds(old,oldNodes),insideOld=!!oldPath&&oldPath.includes(selectedId);
   const current=byId.get(old.path),insideCurrent=scope.has(old.path);
   if(!insideOld&&!insideCurrent)continue;
   if(!current||!insideCurrent||!sameIds(oldPath,ancestorIds(current,byId)))changed.set(old.path,old);
  }
 }
 if(changed.size)return {status:'structureChanged',reason:'渠道父子结构与原缆车配置不一致，请重新配置缆车映射。',leaves,missing:[],changed:[...changed.values()]};
 const index=leafAssignments(mappings),missing=[],owners=new Map();let duplicate=false;
 for(const leaf of leaves){const matches=index.get(leaf.path);if(!matches||!matches.size){missing.push(leaf);continue;}if(matches.size!==1)duplicate=true;for(const [id,row] of matches)owners.set(id,row);}
 if(duplicate)return {status:'conflict',reason:'同一末级渠道存在重复归属，请先检查缆车配置。',leaves,missing};
 if(missing.length)return {status:'missing',reason:'所选渠道范围内有'+missing.length+'个末级渠道未配置映射。',leaves,missing};
 if(owners.size!==1)return {status:'mixed',reason:'所选渠道范围分属不同缆车二级渠道，不能确定唯一归属。',leaves,missing};
 return {status:'matched',row:[...owners.values()][0],leaves,missing};
}
return {flatten,snapshot,prepareView,leafAssignments,matchCurrentTree};
});

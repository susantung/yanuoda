(function(){'use strict';
const h=React.createElement;
const {useEffect,useState}=React;
const {Modal,Form,Input,Button,Space,Table}=antd;

// 沿用QA已有“维护缆车一级渠道”弹窗；只在本地原型演示新增、改名。
window.CablewayLevelOneMaintenance=function({open,onClose,groups,onSave}){
 const [form]=Form.useForm();
 const [editing,setEditing]=useState(null);
 const name=Form.useWatch('name',form);
 useEffect(()=>{if(open){setEditing(null);form.resetFields();}},[open]);
 function cancelEdit(){setEditing(null);form.resetFields();}
 function beginEdit(value){setEditing(value);form.setFieldsValue({name:value});}
 async function save(){
  let values;
  try{values=await form.validateFields();}catch(e){return;}
  if(onSave(editing,values.name.trim())!==false)cancelEdit();
 }
 const columns=[
  {title:'缆车一级渠道',dataIndex:'name',key:'name',ellipsis:true},
  {title:'操作',key:'action',width:88,align:'center',render:(_,row)=>h(Button,{type:'link',size:'small',onClick:()=>beginEdit(row.name)},'改名')}
 ];
 return h(Modal,{
  title:'维护缆车一级渠道',className:'levelOneMaintenanceModal',open,width:600,
  maskClosable:false,onCancel:onClose,
  footer:[h(Button,{key:'close',onClick:onClose},'关闭')]
 },
  h('div',{className:'levelOneEditor'},
   h(Form,{name:'levelOneMaintenance',form,layout:'horizontal',onFinish:save},
    h(Form.Item,{label:editing?'修改名称':'一级渠道名称',name:'name',rules:[{required:true,whitespace:true,message:'请输入缆车一级渠道名称'},{max:15,message:'缆车一级渠道名称最多15个字符'}]},
     h(Input,{placeholder:'请输入缆车一级渠道名称',autoComplete:'off',maxLength:15})
    )
   ),
   h(Space,{size:8,className:'levelOneEditorActions'},
    h(Button,{type:'primary',disabled:!name?.trim(),onClick:save},editing?'保存':'新增'),
    editing?h(Button,{onClick:cancelEdit},'取消修改'):null
   )
  ),
  h('div',{className:'levelOneTable'},h(Table,{
   size:'small',rowKey:'name',columns,dataSource:groups.map(value=>({name:value})),
   pagination:false,tableLayout:'fixed',scroll:{y:240},
   rowClassName:row=>row.name===editing?'is-editing':''
  }))
 );
};
})();

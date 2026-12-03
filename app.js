/* Abigaiu Porto Beauty
 * Configure SUPABASE_URL e SUPABASE_ANON_KEY com os dados do seu projeto.
 * Nunca coloque service_role key neste arquivo.
 */
const SUPABASE_URL = "https://taucwxpsmepgkodcmuvp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_UgDVTSjO_enlaLjXfZst0g_TDpMOYiU";


const catalogoInicial = [
  ["Volume egípcio","Cílios",165],["Mega egípcio","Cílios",200],
  ["Volume brasileiro","Cílios",140],["Mega brasileiro","Cílios",190],
  ["Brasileiro light","Cílios",120],["Efeito aurora","Cílios",140],
  ["Fio a fio clássico","Cílios",130],["Manutenção de cílios","Cílios",110],
  ["Remoção de cílios","Cílios",35],["Alongamento em gel","Unhas",180],
  ["Fibra de vidro","Unhas",200],["Banho de gel","Unhas",130],
  ["Esmaltação em gel (mãos)","Unhas",90],["Esmaltação em gel (pés)","Unhas",90],
  ["Manutenção do alongamento","Unhas",115],["Manutenção do banho de gel","Unhas",100],
  ["Remoção de alongamento","Unhas",40],["Encapsulada / Baby boomer","Unhas",30],
  ["Unha quebrada","Unhas",8],["Design com henna","Sobrancelhas",50],
  ["Design de sobrancelha","Sobrancelhas",40],["Mão","Mãos e pés",35],
  ["Pé","Mãos e pés",45],["Buço","Sobrancelhas",12],
  ["Mão e pé","Mãos e pés",70],["Plástica dos pés","Mãos e pés",45]
];

let db = null, currentUser = null, services = [], attendances = [], expenses = [], selectedItems = [];
const $ = id => document.getElementById(id);
const money = value => Number(value || 0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const number = value => Number(value || 0);
const today = () => new Date().toLocaleDateString("en-CA");
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const monthValue = () => $("monthFilter").value || today();
const dateInMonth = date => String(date || "").slice(0,7) === monthValue();

function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function setMessage(id,message,isError=true){const el=$(id);if(el){el.textContent=message;el.style.color=isError?"var(--red)":"var(--green)"}}
function configured(){return !SUPABASE_URL.startsWith("COLE_AQUI") && !SUPABASE_ANON_KEY.startsWith("COLE_AQUI") && window.supabase}
function showAuth(){$("authView").classList.remove("hidden");$("appView").classList.add("hidden")}
function showApp(){$("authView").classList.add("hidden");$("appView").classList.remove("hidden");$("userEmail").textContent=currentUser?.email||""}
function currencyInput(v){return Number(v||0).toFixed(2)}
function page(name){
  document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
  $(name+"Page").classList.remove("hidden");
  document.querySelectorAll(".nav-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===name));
  $("pageTitle").textContent=({dashboard:"Visão geral",attendances:"Atendimentos",expenses:"Despesas",services:"Serviços e preços"})[name];
  if(name==="attendances")renderAttendances();
  if(name==="expenses")renderExpenses();
  if(name==="services")renderServices();
}
async function loadAll(){
  const [s,a,e]=await Promise.all([
    db.from("services").select("*").eq("active",true).order("category").order("name"),
    db.from("attendances").select("*, attendance_items(*)").order("attendance_date",{ascending:false}).limit(500),
    db.from("expenses").select("*").order("expense_date",{ascending:false}).limit(500)
  ]);
  for(const result of [s,a,e])if(result.error)throw result.error;
  services=s.data||[];attendances=a.data||[];expenses=e.data||[];
  renderEverything();
}
async function seedCatalog(){
  const {count,error}=await db.from("services").select("id",{count:"exact",head:true});
  if(error)throw error;
  if(count===0){
    const rows=catalogoInicial.map(([name,category,price])=>({user_id:currentUser.id,name,category,price}));
    const {error:insertError}=await db.from("services").insert(rows);
    if(insertError)throw insertError;
  }
}
function renderEverything(){renderDashboard();renderAttendances();renderExpenses();renderServices();fillServicePicker()}
function renderDashboard(){
  const month=monthValue(),monthAtt=attendances.filter(a=>dateInMonth(a.attendance_date)),monthExp=expenses.filter(e=>dateInMonth(e.expense_date));
  const received=monthAtt.reduce((n,a)=>n+number(a.received_amount),0),spent=monthExp.reduce((n,e)=>n+number(e.amount),0);
  $("metricReceived").textContent=money(received);$("metricExpenses").textContent=money(spent);$("metricProfit").textContent=money(received-spent);$("metricCount").textContent=monthAtt.length;
  const recent=monthAtt.slice(0,6);
  $("recentAttendances").innerHTML=recent.length?table(["Data","Cliente","Recebido","Pagamento"],recent.map(a=>`<tr><td>${formatDate(a.attendance_date)}</td><td>${escapeHtml(a.client_name)}</td><td class="money">${money(a.received_amount)}</td><td>${paymentBadge(a)}</td></tr>`)):'<div class="empty-state">Nenhum atendimento registrado neste mês.</div>';
}
function table(headers,rows){return `<table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`}
function formatDate(d){if(!d)return "—";const [y,m,day]=d.slice(0,10).split("-");return `${day}/${m}/${y}`}
function paymentBadge(a){const status=number(a.received_amount)>=number(a.total_amount)?"pago":number(a.received_amount)>0?"parcial":"pendente";return `<span class="status ${status}">${status==="pago"?"Pago":status==="parcial"?"Parcial":"Pendente"}</span>`}
function renderAttendances(){
  const rows=attendances.filter(a=>dateInMonth(a.attendance_date));
  $("attendanceCount").textContent=`${rows.length} registros`;
  $("attendanceTable").innerHTML=rows.length?table(["Data","Cliente","Serviços","Total","Recebido","Status","Ações"],rows.map(a=>{
    const names=(a.attendance_items||[]).map(i=>i.service_name).join(", ")||"—";
    return `<tr><td>${formatDate(a.attendance_date)}</td><td><b>${escapeHtml(a.client_name)}</b></td><td>${escapeHtml(names)}</td><td class="money">${money(a.total_amount)}</td><td class="money">${money(a.received_amount)}</td><td>${paymentBadge(a)}</td><td><div class="table-actions"><button class="mini-button" data-edit-att="${a.id}">Editar</button><button class="mini-button danger" data-delete-att="${a.id}">Excluir</button></div></td></tr>`;
  })):'<div class="empty-state">Nenhum atendimento neste mês. Registre o primeiro acima.</div>';
}
function renderExpenses(){
  const rows=expenses.filter(e=>dateInMonth(e.expense_date));$("expenseCount").textContent=`${rows.length} registros`;
  $("expenseTable").innerHTML=rows.length?table(["Data","Descrição","Categoria","Valor","Ação"],rows.map(e=>`<tr><td>${formatDate(e.expense_date)}</td><td>${escapeHtml(e.description)}</td><td>${escapeHtml(e.category)}</td><td class="money">${money(e.amount)}</td><td><button class="mini-button danger" data-delete-exp="${e.id}">Excluir</button></td></tr>`)):'<div class="empty-state">Nenhuma despesa neste mês.</div>';
}
function renderServices(){
  $("serviceCount").textContent=`${services.length} serviços`;
  const groups={};services.forEach(s=>(groups[s.category]??=[]).push(s));
  const rows=Object.entries(groups).flatMap(([cat,list])=>list.map(s=>`<tr><td>${escapeHtml(s.name)}</td><td>${escapeHtml(cat)}</td><td class="money">${s.price===null?'<span class="muted">A definir</span>':money(s.price)}</td><td><div class="table-actions"><button class="mini-button" data-edit-service="${s.id}">Editar</button><button class="mini-button danger" data-delete-service="${s.id}">Excluir</button></div></td></tr>`));
  $("serviceTable").innerHTML=rows.length?table(["Serviço","Categoria","Preço padrão","Ação"],rows):'<div class="empty-state">Cadastre seu primeiro serviço.</div>';
  fillServicePicker();
}
function fillServicePicker(){
  $("servicePicker").innerHTML='<option value="">Selecione um serviço para adicionar</option>'+services.map(s=>`<option value="${s.id}">${escapeHtml(s.name)} · ${s.price===null?"A definir":money(s.price)}</option>`).join("");
}

/* Atualiza total e valor recebido automaticamente. */
function updateTotals(){
  const subtotal=selectedItems.reduce((n,i)=>n+number(i.unit_price),0);
  const discount=number($("discount").value);
  const total=Math.max(0,subtotal-discount);

  $("totalAmount").value=currencyInput(total);
  $("receivedAmount").value=currencyInput(total);
}
function renderSelected(){
  $("selectedServices").innerHTML=selectedItems.length?selectedItems.map((item,index)=>`<div class="selected-item"><strong>${escapeHtml(item.service_name)}</strong><input type="number" min="0" step="0.01" aria-label="Preço de ${escapeHtml(item.service_name)}" data-item-price="${index}" value="${currencyInput(item.unit_price)}"><button type="button" class="remove-item" data-remove-item="${index}" aria-label="Remover serviço">×</button></div>`).join(""):'<p class="muted empty-hint">Nenhum serviço adicionado.</p>';
  updateTotals();
}
function resetAttendanceForm(){
  $("attendanceForm").reset();$("attendanceId").value="";$("attendanceDate").value=today();$("discount").value="0";$("totalAmount").value="0";$("receivedAmount").value="0";selectedItems=[];renderSelected();$("attendanceFormTitle").textContent="Novo atendimento";$("cancelAttendanceEdit").classList.add("hidden");setMessage("attendanceFormMessage","");
}
function addSelectedService(service){
  selectedItems.push({service_id:service.id,service_name:service.name,unit_price:number(service.price)});
  renderSelected();
}
function editAttendance(id){
  const a=attendances.find(x=>x.id===id);if(!a)return;
  $("attendanceId").value=a.id;$("clientName").value=a.client_name;$("attendanceDate").value=a.attendance_date;$("discount").value=currencyInput(a.discount);$("totalAmount").value=currencyInput(a.total_amount);$("receivedAmount").value=currencyInput(a.received_amount);$("paymentMethod").value=a.payment_method;$("attendanceNotes").value=a.notes||"";
  selectedItems=(a.attendance_items||[]).map(i=>({id:i.id,service_id:i.service_id,service_name:i.service_name,unit_price:number(i.unit_price)}));
  renderSelected();
  $("totalAmount").value=currencyInput(a.total_amount);
  $("receivedAmount").value=currencyInput(a.received_amount);
  $("attendanceFormTitle").textContent="Editar atendimento";$("cancelAttendanceEdit").classList.remove("hidden");$("attendanceFormPanel").scrollIntoView({behavior:"smooth",block:"start"});
}
async function saveAttendance(event){
  event.preventDefault();setMessage("attendanceFormMessage","");
  const total=number($("totalAmount").value),received=number($("receivedAmount").value),discount=number($("discount").value);
  if(!selectedItems.length){setMessage("attendanceFormMessage","Adicione pelo menos um serviço.");return}
  if(received>total){setMessage("attendanceFormMessage","O valor recebido não pode ser maior que o total.");return}
  const id=$("attendanceId").value;
  const payload={user_id:currentUser.id,client_name:$("clientName").value.trim(),attendance_date:$("attendanceDate").value,discount,total_amount:total,received_amount:received,payment_method:$("paymentMethod").value,notes:$("attendanceNotes").value.trim()};
  try{
    let attendanceId=id;
    if(id){const {error}=await db.from("attendances").update(payload).eq("id",id);if(error)throw error;const del=await db.from("attendance_items").delete().eq("attendance_id",id);if(del.error)throw del.error}
    else{const {data,error}=await db.from("attendances").insert(payload).select("id").single();if(error)throw error;attendanceId=data.id}
    const itemRows=selectedItems.map(i=>({attendance_id:attendanceId,user_id:currentUser.id,service_id:i.service_id||null,service_name:i.service_name,unit_price:number(i.unit_price)}));
    const {error:itemError}=await db.from("attendance_items").insert(itemRows);if(itemError)throw itemError;
    resetAttendanceForm();await loadAll();toast("Atendimento salvo.");
  }catch(error){setMessage("attendanceFormMessage",error.message||"Não foi possível salvar.")}
}
async function saveExpense(event){
  event.preventDefault();setMessage("expenseMessage","");
  const payload={user_id:currentUser.id,description:$("expenseDescription").value.trim(),expense_date:$("expenseDate").value,category:$("expenseCategory").value,amount:number($("expenseAmount").value)};
  try{const {error}=await db.from("expenses").insert(payload);if(error)throw error;$("expenseForm").reset();$("expenseDate").value=today();await loadAll();toast("Despesa salva.");}catch(error){setMessage("expenseMessage",error.message||"Não foi possível salvar.")}
}
async function saveService(event){
  event.preventDefault();setMessage("serviceMessage","");
  const raw=$("servicePrice").value;
  const payload={user_id:currentUser.id,name:$("serviceName").value.trim(),category:$("serviceCategory").value,price:raw===""?null:number(raw),active:true};
  try{const {error}=await db.from("services").insert(payload);if(error)throw error;$("serviceForm").reset();await loadAll();toast("Serviço cadastrado.");}catch(error){setMessage("serviceMessage",error.message||"Não foi possível salvar.")}
}
async function deleteRow(tableName,id,label){
  if(!confirm(`Deseja realmente excluir ${label}?`))return;
  const {error}=await db.from(tableName).delete().eq("id",id);
  if(error){toast(error.message);return}await loadAll();toast("Registro excluído.");
}
async function editService(id){
  const s=services.find(x=>x.id===id);if(!s)return;
  const name=prompt("Nome do serviço:",s.name);if(name===null)return;
  const priceText=prompt("Preço padrão em reais (deixe vazio para A definir):",s.price===null?"":String(s.price));if(priceText===null)return;
  const price=priceText.trim()===""?null:Number(priceText.replace(",","."));
  if(price!==null&&(!Number.isFinite(price)||price<0)){toast("Informe um preço válido.");return}
  const {error}=await db.from("services").update({name:name.trim(),price}).eq("id",id);
  if(error){toast(error.message);return}await loadAll();toast("Serviço atualizado.");
}
function wireEvents(){
  $("authForm").addEventListener("submit",async e=>{e.preventDefault();setMessage("authMessage","");const email=$("authEmail").value.trim(),password=$("authPassword").value;const signup=$("authSubmit").dataset.mode==="signup";const result=signup?await db.auth.signUp({email,password}):await db.auth.signInWithPassword({email,password});if(result.error){setMessage("authMessage",result.error.message);return}if(signup&&!result.data.session){setMessage("authMessage","Conta criada. Verifique seu e-mail para confirmar o cadastro.",false);return}currentUser=result.data.user;await startApp()});
  $("showSignup").addEventListener("click",()=>{const signup=$("authSubmit").dataset.mode!=="signup";$("authSubmit").dataset.mode=signup?"signup":"login";$("authSubmit").textContent=signup?"Criar conta":"Entrar";$("showSignup").textContent=signup?"Já tenho uma conta":"Criar minha conta";$("authPassword").autocomplete=signup?"new-password":"current-password";setMessage("authMessage","")});
  $("forgotPassword").addEventListener("click",async()=>{const email=$("authEmail").value.trim();if(!email){setMessage("authMessage","Digite seu e-mail primeiro.");return}const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:location.href});setMessage("authMessage",error?error.message:"Se o e-mail estiver cadastrado, você receberá instruções para redefinir a senha.",!error)});
  $("logoutBtn").addEventListener("click",async()=>{await db.auth.signOut();currentUser=null;showAuth()});
  document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>page(b.dataset.page)));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>page(b.dataset.go)));
  $("quickAdd").addEventListener("click",()=>{page("attendances");resetAttendanceForm();$("attendanceFormPanel").scrollIntoView({behavior:"smooth"})});
  $("newAttendanceBtn").addEventListener("click",()=>{resetAttendanceForm();$("attendanceFormPanel").scrollIntoView({behavior:"smooth"})});
  $("cancelAttendanceEdit").addEventListener("click",resetAttendanceForm);
  $("attendanceForm").addEventListener("submit",saveAttendance);$("expenseForm").addEventListener("submit",saveExpense);$("serviceForm").addEventListener("submit",saveService);
  $("servicePicker").addEventListener("change",e=>{const s=services.find(x=>x.id===e.target.value);if(s)addSelectedService(s);e.target.value=""});
  $("selectedServices").addEventListener("click",e=>{const b=e.target.closest("[data-remove-item]");if(b){selectedItems.splice(Number(b.dataset.removeItem),1);renderSelected()}});
  $("selectedServices").addEventListener("change",e=>{if(e.target.matches("[data-item-price]")){selectedItems[Number(e.target.dataset.itemPrice)].unit_price=number(e.target.value);updateTotals()}});
  $("discount").addEventListener("input",updateTotals);

  // Se editar manualmente o valor recebido, o sistema respeita o valor informado.
  $("receivedAmount").addEventListener("input",()=>{});
  $("attendanceTable").addEventListener("click",e=>{const edit=e.target.closest("[data-edit-att]"),del=e.target.closest("[data-delete-att]");if(edit)editAttendance(edit.dataset.editAtt);if(del)deleteRow("attendances",del.dataset.deleteAtt,"este atendimento")});
  $("expenseTable").addEventListener("click",e=>{const del=e.target.closest("[data-delete-exp]");if(del)deleteRow("expenses",del.dataset.deleteExp,"esta despesa")});
  $("serviceTable").addEventListener("click",e=>{const edit=e.target.closest("[data-edit-service]"),del=e.target.closest("[data-delete-service]");if(edit)editService(edit.dataset.editService);if(del)deleteRow("services",del.dataset.deleteService,"este serviço")});
  $("monthFilter").addEventListener("change",renderEverything);
}
async function startApp(){
  showApp();$("monthFilter").value=today().slice(0,7);$("attendanceDate").value=today();$("expenseDate").value=today();
  try{await seedCatalog();await loadAll();page("dashboard")}catch(error){toast(error.message||"Erro ao carregar os dados.");console.error(error)}
}
async function init(){
  if(!configured()){$("configWarning").classList.remove("hidden");$("authSubmit").disabled=true;$("authSubmit").textContent="Configure o Supabase";return}
  db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);wireEvents();
  const {data:{session}}=await db.auth.getSession();
  if(session){currentUser=session.user;await startApp()}else showAuth();
  db.auth.onAuthStateChange(async(_event,session)=>{if(session&&!currentUser){currentUser=session.user;await startApp()}else if(!session&&currentUser){currentUser=null;showAuth()}});
}
document.addEventListener("DOMContentLoaded",init);

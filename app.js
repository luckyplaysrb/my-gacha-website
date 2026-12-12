// Your card set. Replace names and rarities in this list whenever you are ready.
const CARDS = [
  {id:1,name:"Day 1",rarity:"Common",image:"assets/Sfd1.png"},
  {id:2,name:"Day 2",rarity:"Rare",image:"assets/Sfd2.png"},
  {id:3,name:"Day 3",rarity:"Common",image:"assets/Sfd3.png"},
  {id:4,name:"Day 4",rarity:"Epic",image:"assets/Sfd4.png"},
  {id:5,name:"Day 5",rarity:"Common",image:"assets/Sfd5.png"},
  {id:6,name:"Day 6",rarity:"Rare",image:"assets/Sfd6.png"},
  {id:8,name:"Day 8",rarity:"Epic",image:"assets/Sfd8.png"},
  {id:9,name:"Day 9",rarity:"Legendary",image:"assets/Sfd9.png"},
  {id:10,name:"Day 10",rarity:"Legendary",image:"assets/Sfd10.png"}
];
const STARTER_COINS = 500;
const SUPABASE_URL = ""; // Add your Supabase project URL
const SUPABASE_ANON_KEY = ""; // Add your Supabase anon/public key
const client = (SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

let state = loadLocal();
let currentUser = null;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
function loadLocal(){try{return JSON.parse(localStorage.getItem("yourGachaSave"))||{coins:STARTER_COINS,owned:{}}}catch{return {coins:STARTER_COINS,owned:{}}}}
function persistLocal(){localStorage.setItem("yourGachaSave",JSON.stringify(state));}
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function rarityWeight(r){return ({Common:58,Rare:26,Epic:12,Legendary:4})[r]||1}
function pickCard(){let pool=[];CARDS.forEach(c=>{for(let i=0;i<rarityWeight(c.rarity);i++)pool.push(c)});return pool[Math.floor(Math.random()*pool.length)]}
function render(){
  const unique=Object.keys(state.owned).filter(k=>state.owned[k]>0).length;
  $("#coin-count").textContent=state.coins;
  $("#owned-count").textContent=unique;
  $("#total-count").textContent=CARDS.length;
  $("#progress-value").textContent=Math.round(unique/CARDS.length*100)+"%";
  $("#collection-summary").textContent=`${unique} / ${CARDS.length} discovered`;
  renderCards();
}
function renderCards(){
  let list=[...CARDS],q=$("#search-input").value.toLowerCase(),rarity=$("#rarity-filter").value,sort=$("#sort-filter").value;
  list=list.filter(c=>(rarity==="all"||c.rarity===rarity)&&c.name.toLowerCase().includes(q));
  list.sort((a,b)=>sort==="name"?a.name.localeCompare(b.name):sort==="rarity"?rarityWeight(b.rarity)-rarityWeight(a.rarity):a.id-b.id);
  $("#card-grid").innerHTML=list.map(c=>{
    const count=state.owned[c.id]||0,locked=!count;
    return `<article class="collect-card ${locked?'locked':''}" data-card="${c.id}"><img src="${c.image}" alt="${c.name}"><span class="owned-tag">${locked?'NOT FOUND':'× '+count}</span><h3>${locked?'Undiscovered':c.name}</h3><p class="rarity ${c.rarity}">${locked?'???':c.rarity}</p></article>`;
  }).join("");
  $$(".collect-card").forEach(el=>el.addEventListener("click",()=>showDetail(+el.dataset.card)));
}
function openTab(tab){
  $("#summon-panel").classList.toggle("hidden",tab!=="summon");
  $("#collection-panel").classList.toggle("hidden",tab!=="collection");
  $$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
}
function summon(pulls){
  const cost=pulls===1?100:450;
  if(state.coins<cost){toast("Not enough coins!");return}
  state.coins-=cost;
  const drops=[];
  for(let i=0;i<pulls;i++){const c=pickCard();state.owned[c.id]=(state.owned[c.id]||0)+1;drops.push(c)}
  saveState();render();
  $("#drop-grid").innerHTML=drops.map((c,i)=>`<div class="drop-card" style="animation-delay:${i*.08}s"><img src="${c.image}"><b>${c.name}</b><small class="rarity ${c.rarity}">${c.rarity}</small></div>`).join("");
  $("#result-modal").classList.remove("hidden");
}
function showDetail(id){
  const c=CARDS.find(x=>x.id===id),count=state.owned[id]||0;
  $("#detail-content").innerHTML=`<img class="detail-image" src="${c.image}"><h2>${count?c.name:"Undiscovered card"}</h2><p class="rarity ${c.rarity}">${count?c.rarity:"???"}</p><p class="subtle">${count?`You own ${count} ${count===1?'copy':'copies'}.`:"Open packs to discover this card."}</p>`;
  $("#detail-modal").classList.remove("hidden");
}
async function saveState(){
  persistLocal();
  if(client&&currentUser){
    const {error}=await client.from("player_saves").upsert({user_id:currentUser.id,save_data:state,updated_at:new Date().toISOString()},{onConflict:"user_id"});
    if(error)toast("Cloud save failed. Your device save is safe.");
  }
}
async function loadCloud(){
  if(!client||!currentUser)return;
  const {data,error}=await client.from("player_saves").select("save_data").eq("user_id",currentUser.id).maybeSingle();
  if(error){toast("Could not load cloud save.");return}
  if(data?.save_data){state=data.save_data;persistLocal()}else{await saveState()}
  render();
}
async function connectDiscord(){
  if(!client){toast("Discord login needs the Supabase setup in README.");return}
  const {error}=await client.auth.signInWithOAuth({provider:"discord",options:{redirectTo:location.origin+location.pathname}});
  if(error)toast(error.message);
}
async function initAuth(){
  if(!client)return;
  const {data}=await client.auth.getSession();
  currentUser=data.session?.user||null;updateAccount();if(currentUser)await loadCloud();
  client.auth.onAuthStateChange(async(_event,session)=>{currentUser=session?.user||null;updateAccount();if(currentUser)await loadCloud()});
}
function updateAccount(){
  $("#login-btn").classList.toggle("hidden",!!currentUser);
  $("#logout-btn").classList.toggle("hidden",!currentUser);
  if(currentUser)$("#login-btn").textContent="Discord connected";
}
$$(".nav-link").forEach(b=>b.addEventListener("click",()=>openTab(b.dataset.tab)));
$$(".summon-btn[data-pulls]").forEach(b=>b.addEventListener("click",()=>summon(+b.dataset.pulls)));
$("#login-btn").addEventListener("click",connectDiscord);
$("#logout-btn").addEventListener("click",async()=>{if(client)await client.auth.signOut();currentUser=null;updateAccount();toast("Logged out.")});
$("#search-input").addEventListener("input",renderCards);
$("#rarity-filter").addEventListener("change",renderCards);
$("#sort-filter").addEventListener("change",renderCards);
$("#continue-btn").addEventListener("click",()=>$("#result-modal").classList.add("hidden"));
$$(".close-modal").forEach(b=>b.addEventListener("click",()=>b.closest(".modal").classList.add("hidden")));
$$(".modal-backdrop").forEach(b=>b.addEventListener("click",()=>b.parentElement.classList.add("hidden")));
render();updateAccount();initAuth();

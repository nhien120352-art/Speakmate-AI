const topics = [
  {id:"family",name:"My Family",vi:"Gia đình",question:"How many people are there in your family?",questionVi:"Gia đình bạn có bao nhiêu người?",hint:"Start with: There are ... people in my family."},
  {id:"routine",name:"Daily Routines",vi:"Thói quen hằng ngày",question:"What do you usually do in the morning?",questionVi:"Bạn thường làm gì vào buổi sáng?",hint:"Start with: I usually ... in the morning."},
  {id:"food",name:"Food & Drinks",vi:"Ẩm thực",question:"What is your favorite food and why?",questionVi:"Món ăn yêu thích của bạn là gì và tại sao?",hint:"Start with: My favorite food is ... because ..."},
  {id:"school",name:"School & Hobbies",vi:"Trường học và sở thích",question:"What do you like doing in your free time?",questionVi:"Bạn thích làm gì vào thời gian rảnh?",hint:"Start with: In my free time, I like ..."}
];
const $ = id => document.getElementById(id);
const views = ["homeView","setupView","practiceView","resultView"];
let level = "Beginner", topic = null, currentQuestion = "", history = [], scores = [], recognition = null, busy = false;
let sessionStartedAt = 0;

function showView(id){ views.forEach(v=>$(v).classList.toggle("hidden",v!==id)); window.scrollTo({top:0,behavior:"smooth"}); }
function getStats(){ try{return JSON.parse(localStorage.getItem("speakmate_stats")||'{"sessions":[],"answers":[]}')}catch{return {sessions:[],answers:[]}} }
function saveStats(stats){ localStorage.setItem("speakmate_stats",JSON.stringify(stats)); }
function renderStats(){
 const s=getStats(); $("sessionCount").textContent=s.sessions.length; $("answerCount").textContent=s.answers.length;
 $("averageScore").textContent=s.answers.length?(s.answers.reduce((a,b)=>a+b.score,0)/s.answers.length).toFixed(1):"—";
}
function addBubble(who,text,translation=""){
 const el=document.createElement("div");el.className=`bubble ${who}`;el.textContent=text;
 if(translation){const t=document.createElement("span");t.className="translation";t.textContent=translation;el.appendChild(t)}
 $("chatLog").appendChild(el);$("chatLog").scrollTop=$("chatLog").scrollHeight;
}
function addFeedback(r){
 const el=document.createElement("div");el.className="feedback";
 const line=(label,value)=>{const p=document.createElement("p");const b=document.createElement("strong");b.textContent=label+" ";p.append(b,document.createTextNode(value||""));el.appendChild(p)};
 line("Câu sửa:",r.corrected); if(r.natural)line("Tự nhiên hơn:",r.natural);
 line("Giải thích:",r.explanation_vi);line("Nhận xét:",r.encouragement_vi);
 line("Điểm luyện tập:",`${r.score}/10 · ${r.error_type||"—"}`);
 $("chatLog").appendChild(el);$("chatLog").scrollTop=$("chatLog").scrollHeight;
}
function setupTopics(){
 $("topicOptions").innerHTML="";
 topics.forEach((t,i)=>{const b=document.createElement("button");b.className="topic-card"+(i===0?" selected":"");b.innerHTML=`<b>${t.name}</b><span>${t.vi}</span>`;b.addEventListener("click",()=>{topic=t;document.querySelectorAll(".topic-card").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");$("beginSessionBtn").disabled=false});$("topicOptions").appendChild(b)});
 topic=topics[0];$("beginSessionBtn").disabled=false;
}
function startSession(){
 history=[];scores=[];sessionStartedAt=Date.now();$("chatLog").innerHTML="";$("hintBox").classList.add("hidden");$("answerInput").value="";
 currentQuestion=topic.question;$("practiceMeta").textContent=`${level} · ${topic.name}`;
 addBubble("ai",currentQuestion,topic.questionVi);showView("practiceView");speak(currentQuestion);
 updateProgress();
}
function speak(text){
 if(!("speechSynthesis" in window))return;
 window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="en-US";u.rate=level==="Beginner"?.82:.96;window.speechSynthesis.speak(u);
}
function updateProgress(){$("questionProgress").textContent=`${scores.length} câu trả lời`;$("progressFill").style.width=Math.min(100,scores.length*10)+"%"}
async function submitAnswer(){
 if(busy)return;const answer=$("answerInput").value.trim();if(!answer){$("answerInput").focus();return}
 busy=true;$("sendBtn").disabled=true;$("sendBtn").textContent="Đang phân tích...";
 addBubble("user",answer);$("answerInput").value="";
 try{
  const res=await fetch("/api/coach",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({level,topic:topic.name,question:currentQuestion,answer,history})});
  const data=await res.json();if(!res.ok)throw new Error(data.error||"Không thể kết nối AI.");
  addFeedback(data);scores.push(Number(data.score)||0);history.push({question:currentQuestion,answer,corrected:data.corrected});
  const stats=getStats();stats.answers.push({date:new Date().toISOString(),topic:topic.name,level,score:Number(data.score)||0,errorType:data.error_type||"Unknown"});saveStats(stats);
  currentQuestion=data.next_question;addBubble("ai",currentQuestion,data.next_question_vi||"");updateProgress();
 }catch(err){addBubble("ai","Mình chưa thể phân tích câu trả lời lúc này. Bạn hãy kiểm tra kết nối hoặc cấu hình API rồi thử lại nhé.\n\nChi tiết: "+err.message)}
 finally{busy=false;$("sendBtn").disabled=false;$("sendBtn").textContent="Gửi câu trả lời"}
}
function finishSession(){
 if(!scores.length){showView("homeView");return}
 const avg=scores.reduce((a,b)=>a+b,0)/scores.length;
 const stats=getStats();stats.sessions.push({date:new Date().toISOString(),topic:topic.name,level,answers:scores.length,average:Number(avg.toFixed(1)),durationSeconds:Math.round((Date.now()-sessionStartedAt)/1000)});saveStats(stats);
 $("finalScore").textContent=avg.toFixed(1);$("finalAnswers").textContent=scores.length;$("finalTopic").textContent=topic.name;$("finalLevel").textContent=level;
 $("nextTip").textContent=avg>=8?"Rất tốt! Hãy thử chủ đề mới hoặc tăng lên trình độ Basic.":"Hãy xem lại phần giải thích lỗi và luyện lại chủ đề này vào ngày mai.";
 showView("resultView");
}
function setupSpeech(){
 const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SpeechRecognition){$("micBtn").disabled=true;$("micStatus").textContent="Trình duyệt này chưa hỗ trợ nhận diện giọng nói. Bạn vẫn có thể nhập câu trả lời.";return}
 recognition=new SpeechRecognition();recognition.lang="en-US";recognition.interimResults=false;recognition.maxAlternatives=1;
 recognition.onstart=()=>{$("micStatus").textContent="Đang nghe... hãy nói bằng tiếng Anh."; $("micBtn").classList.add("listening")};
 recognition.onresult=e=>{$("answerInput").value=e.results[0][0].transcript;$("micStatus").textContent="Đã nhận diện. Bạn có thể chỉnh sửa trước khi gửi."};
 recognition.onerror=e=>{$("micStatus").textContent="Micro gặp sự cố: "+e.error+". Bạn có thể nhập văn bản."};
 recognition.onend=()=>{$("micBtn").classList.remove("listening")};
}
$("startBtn").addEventListener("click",()=>{setupTopics();showView("setupView")});
document.querySelectorAll("[data-level]").forEach(b=>b.addEventListener("click",()=>{level=b.dataset.level;document.querySelectorAll("[data-level]").forEach(x=>x.classList.toggle("selected",x===b))}));
$("beginSessionBtn").addEventListener("click",startSession);
$("sendBtn").addEventListener("click",submitAnswer);
$("answerInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();submitAnswer()}});
$("hintBtn").addEventListener("click",()=>{$("hintBox").textContent=topic.hint;$("hintBox").classList.remove("hidden")});
$("repeatBtn").addEventListener("click",()=>speak(currentQuestion));
$("micBtn").addEventListener("click",()=>{if(recognition){try{recognition.start()}catch{$("micStatus").textContent="Micro đang hoạt động. Hãy đợi một chút."}}});
$("exitPractice").addEventListener("click",finishSession);
$("homeBtn").addEventListener("click",()=>{renderStats();showView("homeView")});
document.querySelectorAll("[data-back]").forEach(b=>b.addEventListener("click",()=>showView("homeView")));
setupSpeech();renderStats();

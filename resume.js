const network=window.navigator?.connection
const saveBytes=!!(network?.saveData||['slow-2g','2g','3g'].includes(network?.effectiveType)||network?.downlink<1.6)
const compactDevice=saveBytes||matchMedia('(pointer: coarse)').matches||innerWidth<=760||window.navigator?.deviceMemory<=4
// One source for the recruiter view, landmarks, world maps and progress.
const contactLinks=[
 ['Email','mailto:6387siddhartha@gmail.com'],['Call','tel:+919335692970'],
 ['LinkedIn','https://www.linkedin.com/in/siddhartha-singh-3939s'],
 ['GitHub','https://github.com/Siddhartha39'],['Portfolio','https://siddharthaportfolio3939.vercel.app/']
]
const repo=slug=>['GitHub','https://github.com/Siddhartha39/'+slug]
const cert=url=>['Certificate',url]
const chapters=[
 [
  ['Siddhartha Singh','Developer · Kanpur, India','I’m a prefinal-year computer science student at PSIT Kanpur. I build full-stack applications and AI security tools, and I evaluate coding agents at Handshake AI.',contactLinks],
  ['PSIT Kanpur','September 2024 – July 2028','Pranveer Singh Institute of Technology, Kanpur, Uttar Pradesh. B.Tech. in Computer Science Engineering. CGPA 7.3/10.'],
  ['Get in touch','Kanpur · Uttar Pradesh','6387siddhartha@gmail.com · +91 9335692970',contactLinks]
 ],
 [
  ['CyberGuard AI','Python · React · FastAPI · Scikit-learn · NLP · RAG','Detects phishing and brand impersonation with URL features, ensemble learning, DNS and TLS data, and 64-bit perceptual hashes. A RAG copilot explains findings using DNS, TLS and DOM evidence. Includes a Chrome extension, Android app and password checks with Have I Been Pwned and Shannon entropy.',[['Live demo','https://cyberguard-aii.vercel.app/'],repo('Cyberguard-AI')]],
  ['SafePath','React · Node.js · Express.js · MongoDB · WebSockets · GPS','Drivers report accidents and hazards in real time. I optimized MongoDB queries and the reporting workflow to deliver nearby alerts faster.',[repo('Safepath')]],
  ['CampusKart','React · Node.js · MongoDB · WebSockets','A student marketplace with image listings, real-time chat, comments and sharing. WebSocket feeds cover internships, placements, campus events and hackathons.',[['Live demo','https://www.campuskart.shop/'],repo('campuskart_93')]],
  ['SwasthFarm','HTML · CSS · JavaScript · Firebase · AI chatbot','Poultry management for over 10,000 birds, with weather alerts and an AI chatbot that answers farmers’ biosecurity questions.',[['Live demo','https://swasthfarm.netlify.app/'],repo('SwasthFarm')]]
 ],
 [
  ['Languages','Programming','C, C++, Python, JavaScript, TypeScript, HTML and SQL. I use Python for threat analysis and JavaScript for interactive interfaces.'],
  ['Development','Frameworks and libraries','React.js, Node.js, Express.js, FastAPI, Tailwind CSS and Vite. SafePath pairs a React client with Node.js and Express.'],
  ['AI and ML','CyberGuard AI','Scikit-learn, NLP feature extraction, perceptual hashing and retrieval-augmented generation (RAG) for threat detection and explanations.'],
  ['Security','Threat analysis','Phishing detection, threat intelligence, TLS inspection and the Chrome Extension API for real-time URL warnings.'],
  ['Data and tools','Databases and workflow','MongoDB, MySQL, Firebase, Git, GitHub, Docker, Postman and Playwright. CampusKart uses MongoDB and SwasthFarm uses Firebase.'],
  ['CS foundations','Coursework','Data structures and algorithms, object-oriented programming, DBMS, operating systems and computer networks.']
 ],
 [
  ['Handshake AI','AI Coding Agent Evaluator · Dec 2026 – Present','On contract projects, I test coding agents on real programming tasks, review generated code for accuracy, bugs and efficiency, and provide technical feedback.'],
  ['Renuvia Recycling','Freelance web developer · Remote · Jan 2026 – Present','I built a responsive website and a CRM to track customer inquiries, leads and follow-ups.',[['Website','https://renuviarecycling.com/']]],
  ['Galaxy Computers','Freelance web developer · Remote · Jan 2026 – Present','I built an e-commerce site and CRM for Galaxy Computers & Services to manage products, leads, follow-ups and sales.',[['Website','https://galaxycomputers.vercel.app/home']]]
 ],
 [
  ['IIT Bombay','Techfest 2026–27','Selected as a College Ambassador for Techfest at IIT Bombay.',[cert('https://i.ibb.co/bgJtWgbG/ca-iit-bombay.png')]],
  ['BuildForge','2nd place · 2026','Placed second at the BuildForge Hackathon organized by Invoqe.',[cert('https://i.ibb.co/bMfH4Xz7/buildforge.jpg')]],
  ['IIT Guwahati','Two finals','Reached the hackathon finals twice at IIT Guwahati.'],
  ['IIT Bhubaneswar','Finalist','Reached the hackathon finals at IIT Bhubaneswar.'],
  ['Smart India Hackathon','13th of 500+ teams','Ranked 13th in the 2025 internal selection round.'],
  ['CampusKart patent','Campus marketplace','Received a patent certificate for CampusKart.',[cert('https://drive.google.com/file/d/1_tJ8aHVgBbpGfgFHh5ZfyA5qSUS-Dwnl/view?usp=sharing')]],
  ['PSIT Tech Expo','Winner','Won the PSIT Tech Expo.',[cert('https://erp.psit.ac.in/Document/Verify/PSITKNP28012557')]],
  ['Protech','Two wins','Won Protech twice for technical projects.',[['Certificate 1','https://erp.psit.ac.in/Document/Verify/PSITKNP23062514'],['Certificate 2','https://erp.psit.ac.in/Document/Verify/PSITKNP23062510']]]
 ],
 [['Nevermore','Secret archive','Explore my earlier mansion portfolio, solve the vault puzzle and discover the hidden rooms.',[repo('portfolio-nevermore'),...contactLinks]]]
]
const locations=[
 [[-6.8,-6],[6.8,-13],[-6.8,8]],
 [[-5.5,-8],[5.5,-8],[-5.5,8],[5.5,8]],
 [[-4,-7],[4,-7],[8,0],[4,7],[-4,7],[-8,0]],
 [[-6,-6],[6,-6],[0,9]],
 [[-4,-4],[4,-4],[-4,-10],[4,-10],[-4,3],[4,3],[-4,9],[4,9]],
 [[0,8]]
]
const visits=new Set()
try{for(const key of JSON.parse(localStorage.mv039visited||'[]'))visits.add(key)}catch{}
const readStop=(j,n)=>visits.has(j+'-'+n)
const foundCount=j=>chapters[j].filter((_,n)=>readStop(j,n)).length
const resumeLinks=links=>'<div class="resumeLinks">'+links.map(([name,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+name+' ↗</a>').join('')+'</div>'
const draftForm='<form class="contactDraft" onsubmit="return draftEmail(this)"><label>Message to Siddhartha<textarea required maxlength="1200" name="note" placeholder="Tell me about your project or opportunity"></textarea></label><button type="submit">Open email draft →</button></form>'
function draftEmail(form){
 window.location.href=contactLinks[0][1]+'?subject=Multiverse%20039%20enquiry&body='+encodeURIComponent(form.elements.note.value)
 return false
}
const downloadCV='<a class="downloadCV" target="_blank" rel="noopener noreferrer" href="https://drive.google.com/file/d/1Y-Zm8PpR7j4_a__4mFnIQ4BZe8_vtXxu/view?usp=sharing">View résumé ↗</a>'
function entryView([name,label,body,links]){
 return '<article class="entryView"><h3>'+name+'</h3><small>'+label+'</small><p>'+body+'</p>'+(links?resumeLinks(links):'')+'</article>'
}
function resumeMenu(){
 if(introActive)document.getElementById('skipIntro').click()
 reset()
 const rows=chapters.slice(0,5).map((items,j)=>'<button class="chapterBtn" onclick="detail('+j+')" style="--tint:'+worlds[j][3]+'"><img src="'+j+'.webp" alt=""><span><small>'+worlds[j][1]+'</small>'+worlds[j][2]+'</span><b>→</b></button>').join('')
 popup('Portfolio / 039','<h2>Siddhartha Singh</h2><p>Computer Science · PSIT Kanpur · Class of 2028</p>'+downloadCV+rows+resumeLinks(contactLinks)+(i>=0?'<button onclick="returnToCards()">Exit world</button>':''))
}
function chapterView(j){
 popup(worlds[j][1],'<h2>'+worlds[j][2]+'</h2>'+chapters[j].map(entryView).join('')+((j===0||j===5)?draftForm:'')+downloadCV+
 '<button class="cta" onclick="'+(i===j?'box.close()':'exploreChapter('+j+')')+'">'+(i===j?'Resume':'Explore')+' '+worlds[j][1]+' →</button><button onclick="portfolio()">Portfolio index</button>')
}
function showMap(){
 reset()
 popup(worlds[i][1],'<h2>Discoveries</h2><p>Choose a destination, then approach it or use '+['Web Snatch','Repulsor','Gravity Well','Gamma Smash','Mjolnir','Soul Drain'][i]+'. Walk to the ✦ marker and press F or tap the prompt for a special action.</p>'+stations.map((st,n)=>'<button onclick="trackStop('+n+')">'+(st.moment||st.throne?'✦ ':readStop(i,st.index)?'✓ ':'')+st.title+'<small>'+Math.round(Math.hypot(avatar.position.x-st.x,avatar.position.z-st.z))+' m</small></button>').join('')+'<button onclick="detail('+i+')">Read chapter →</button>')
}
function trackStop(n){S.userData.remoteUntil=0;S.userData.route=n;box.close()}
function revealTarget(target){
 if(inStreet||!target?.station||target.station.throne||target.station.moment)return
 S.userData.remoteStop=target.station
 S.userData.remoteUntil=time+7
 const st=target.station
 fxRig?.burst(V(st.x,st.y+1.4,st.z),1.55)
}
function refreshProgress(){
 const el=document.getElementById('progress')
 if(el&&i>=0)el.textContent=foundCount(i)+' / '+chapters[i].length+'  ·  Map'
}
function visitStop(st){
 reset()
 S.userData.remoteUntil=0
 if(st.throne||st.moment)return
 const n=st.index
 visits.add(i+'-'+n)
 const complete=foundCount(i)===chapters[i].length
 if(complete&&i<5)done.add(i)
 try{localStorage.mv039visited=JSON.stringify([...visits]);localStorage.mv039=JSON.stringify([...done])}catch{}
 refreshProgress()
 S.userData.route=stations.findIndex(o=>!o.throne&&!o.moment&&!readStop(i,o.index))
 const more=complete?'<button class="cta" onclick="returnToCards()">'+(i!==5&&done.size===5?'Nevermore unlocked':'Choose another hero')+' →</button>':'<button onclick="showMap()">Next discovery →</button>'
 popup(worlds[i][1]+' / '+foundCount(i)+' of '+chapters[i].length,entryView(chapters[i][n])+(i===5?downloadCV+draftForm:i===0&&n===2?draftForm:'')+more+'<button onclick="detail('+i+')">Full chapter</button>')
}

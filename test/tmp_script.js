
        const firebaseConfig = {
            apiKey: "AIzaSyC3zWDoqgPyAgbrjJBJ7X5IIU4LxPBfQkc",
            authDomain: "test-zone-187e6.firebaseapp.com",
            projectId: "test-zone-187e6",
            storageBucket: "test-zone-187e6.firebasestorage.app",
            messagingSenderId: "246281841703",
            appId: "1:246281841703:web:53bceaedb3dd224b14f202",
            measurementId: "G-VBQ7LHT2EM"
        };

        // Active Quiz / Loaded Questions State
        let currentQuiz = {
            title: "Yangi Test",
            category: "Kategoriya",
            questions: []
        };

        // Navigation state tracking
        let currentScreen = "home";

        // Anti-cheat state variables
        let warningCount = 0;

        // Player navigation
        let currentQuestionIndex = 0;
        let userAnswers = [];

        // Timer interval & remaining seconds
        let timerInterval = null;
        let timeRemaining = 0;

        // Temporary editor cache
        let tempQuestions = [];
        let currentlyEditingIndex = null;

        // Firebase State variables
        let db = null;
        let auth = null;
        let currentUser = null;
        let firebaseEnabled = false;
        
        let globalHistoryList = []; // In-memory history list
        let globalTemplatesList = []; // In-memory custom quizzes list

        // Custom Confirmation Modal action holder
        let confirmActionCallback = null;

        // Clean & High-Quality Demo Databases
        const demoTests = {
            math: {
                title: "Mantiqiy-matematika",
                category: "Matematika",
                questions: [
                    {
                        question: "Ketma-ketlikni davom ettiring: 2, 4, 8, 16, 32, ...",
                        options: ["48", "64", "50", "128"],
                        correctAnswer: 1
                    },
                    {
                        question: "Agar 5 ta mushuk 5 minutda 5 ta sichqonni tutsa, 100 ta mushuk 100 ta sichqonni necha minutda tutadi?",
                        options: ["100 minut", "5 minut", "20 minut", "50 minut"],
                        correctAnswer: 1
                    },
                    {
                        question: "Daraxtda 10 ta qush o'tirgan edi. Ovchi bitta qushni otib tushirdi. Daraxtda nechta qush qoldi?",
                        options: ["9 ta", "Hech qaysi (qolganlari uchib ketdi)", "1 ta", "8 ta"],
                        correctAnswer: 1
                    },
                    {
                        question: "Qaysi oylarda 28 kun bor?",
                        options: ["Faqat Fevralda", "Barcha oylarda", "Hech qaysi oyda", "Faqat kabisa yilida"],
                        correctAnswer: 1
                    }
                ]
            },
            english: {
                title: "English Grammar Challenge",
                category: "Ingliz tili",
                questions: [
                    {
                        question: "Which word is a synonym of 'Beautiful'?",
                        options: ["Ugly", "Attractive", "Angry", "Heavy"],
                        correctAnswer: 1
                    },
                    {
                        question: "Complete: 'She ___ to school every day.'",
                        options: ["go", "goes", "gone", "going"],
                        correctAnswer: 1
                    },
                    {
                        question: "Identify the past tense of the verb 'Go'.",
                        options: ["goed", "went", "gone", "was gone"],
                        correctAnswer: 1
                    },
                    {
                        question: "Choose the correct article: 'He is ___ honest man.'",
                        options: ["a", "an", "the", "no article"],
                        correctAnswer: 1
                    }
                ]
            },
            physics: {
                title: "Fizika Qonuniyatlari",
                category: "Fizika",
                questions: [
                    {
                        question: "Yorug'lik tezligi vakuumda taxminan qanchaga teng?",
                        options: ["300,000 km/s", "150,000 km/s", "340 m/s", "1,000,000 km/s"],
                        correctAnswer: 0
                    },
                    {
                        question: "Butun olam tortishish qonunini kim kashf etgan?",
                        options: ["Albert Eynshteyn", "Galileo Galiley", "Isaak Nyuton", "Nikola Tesla"],
                        correctAnswer: 2
                    },
                    {
                        question: "Suv necha gradus selsiyda qaynaydi?",
                        options: ["50 °C", "100 °C", "0 °C", "120 °C"],
                        correctAnswer: 1
                    },
                    {
                        question: "Bosimning xalqaro o'lchov birligi nima?",
                        options: ["Nyuton", "Joul", "Paskal", "Vatt"],
                        correctAnswer: 2
                    }
                ]
            },
            info: {
                title: "Kompyuter savodxonligi",
                category: "Informatika",
                questions: [
                    {
                        question: "Internet tarmog'ining asosi hisoblangan qaysi protokol?",
                        options: ["HTTP", "TCP / IP", "FTP", "DNS"],
                        correctAnswer: 1
                    },
                    {
                        question: "Kompyuter tezkor xotirasi (RAM) qanday vazifani bajaradi?",
                        options: ["Doimiy saqlash", "Quvvat berish", "Vaqtinchalik ishchi ma'lumotlarni saqlash", "Grafik qayta ishlash"],
                        correctAnswer: 2
                    },
                    {
                        question: "Quyidagilardan qaysi biri operatsion tizim (OS) emas?",
                        options: ["Linux", "MS-DOS", "Google Chrome", "macOS"],
                        correctAnswer: 2
                    },
                    {
                        question: "HTML qisqartmasining to'g'ri kengaytmasi qaysi?",
                        options: ["HyperText Markup Language", "HighText Machine Language", "Home Tool Markup Language", "Hyperlink Text Language"],
                        correctAnswer: 0
                    }
                ]
            }
        };

        // --- FIREBASE INITIALIZATION & AUTH (RULE 3) ---
        async function initFirebase() {
            try {
                const configToUse = (typeof __firebase_config !== 'undefined' && __firebase_config) ? JSON.parse(__firebase_config) : firebaseConfig;
                const app = firebase.initializeApp(configToUse);
                auth = firebase.auth();
                db = firebase.firestore();
                firebaseEnabled = true;

                // Auth flow FIRST
                if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                    await auth.signInWithCustomToken(__initial_auth_token);
                } else {
                    await auth.signInAnonymously();
                }

                // Auth State Change listener
                auth.onAuthStateChanged((user) => {
                    if (user) {
                        currentUser = user;
                        setupHistoryListener();
                        setupTemplatesListener();
                    } else {
                        renderHistoryUI([]);
                        renderTemplatesUI([]);
                    }
                });
            } catch (err) {
                console.error("Firebase init failed: ", err);
                renderHistoryUI([]);
                renderTemplatesUI([]);
            }
        }

        // --- REAL-TIME FIRESTORE LISTENERS (RULE 1 & RULE 2) ---
        function setupHistoryListener() {
            if (!firebaseEnabled || !currentUser) return;
            const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
            // RULE 1: STRICT PATH
            const colRef = db.collection(`artifacts/${appId}/users/${currentUser.uid}/history`);
            
            colRef.onSnapshot((querySnapshot) => {
                const list = [];
                querySnapshot.forEach((doc) => {
                    list.push({ docId: doc.id, ...doc.data() });
                });
                // RULE 2: Sort in JS memory (No compound complex queries)
                list.sort((a, b) => new Date(b.date) - new Date(a.date));
                globalHistoryList = list;
                renderHistoryUI(list);
            }, (error) => {
                console.error("Firestore onSnapshot error: ", error);
            });
        }

        function setupTemplatesListener() {
            if (!firebaseEnabled || !currentUser) return;
            const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
            // RULE 1: STRICT PATH
            const colRef = db.collection(`artifacts/${appId}/users/${currentUser.uid}/saved_quizzes`);
            
            colRef.onSnapshot((querySnapshot) => {
                const list = [];
                querySnapshot.forEach((doc) => {
                    list.push({ docId: doc.id, ...doc.data() });
                });
                globalTemplatesList = list;
                renderTemplatesUI(list);
            }, (error) => {
                console.error("Firestore templates onSnapshot error: ", error);
            });
        }

        // Save Attempt to history
        async function saveAttemptToHistory(attempt) {
            if (!firebaseEnabled || !currentUser) return;
            const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
            const colRef = db.collection(`artifacts/${appId}/users/${currentUser.uid}/history`);
            try {
                await colRef.add(attempt);
            } catch (err) {
                console.error("Error saving attempt: ", err);
            }
        }

        // Save Custom Test Template to Cloud
        async function saveQuizToCloud() {
            const title = document.getElementById('quizTitleInput').value.trim() || "Mening Yangi Testim";
            const category = document.getElementById('quizCategoryInput').value.trim() || "Mustaqil Test";

            if (tempQuestions.length === 0) {
                showToast("Dastlab kamida bitta savol qo'shing.", "error");
                return;
            }

            if (!firebaseEnabled || !currentUser) {
                showToast("Xatolik: Bulutli tizim ulangan emas.", "error");
                return;
            }

            const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
            const colRef = db.collection(`artifacts/${appId}/users/${currentUser.uid}/saved_quizzes`);

            try {
                showToast("Saqlanmoqda...", "info");
                await colRef.add({
                    title: title,
                    category: category,
                    questions: tempQuestions,
                    date: new Date().toISOString()
                });
                showToast("Test bulutli xotiraga saqlandi!", "success");
                tempQuestions = [];
                resetEditorForm();
                updateCreatedQuestionsList();
                goToScreen('saved');
                toggleSavedTab('templates');
            } catch (err) {
                console.error("Error saving template to cloud: ", err);
                showToast("Saqlashda xatolik yuz berdi.", "error");
            }
        }

        // Deleting Custom Quiz Template from cloud
        async function deleteSavedTemplate(docId) {
            if (!firebaseEnabled || !currentUser) return;
            const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
            const docRef = db.doc(`artifacts/${appId}/users/${currentUser.uid}/saved_quizzes/${docId}`);
            try {
                await docRef.delete();
                showToast("Test muvaffaqiyatli o'chirildi.", "success");
            } catch (err) {
                console.error("Error deleting template: ", err);
                showToast("O'chirishda xatolik yuz berdi.", "error");
            }
        }

        // Safe replace for confirm modal
        function openConfirmModal(message, onConfirm) {
            document.getElementById('confirmModalText').innerText = message;
            document.getElementById('confirmModal').classList.remove('hidden');
            document.getElementById('confirmModal').classList.add('flex');
            confirmActionCallback = onConfirm;
        }

        function closeConfirmModal(shouldExecute) {
            document.getElementById('confirmModal').classList.add('hidden');
            document.getElementById('confirmModal').classList.remove('flex');
            if (shouldExecute && confirmActionCallback) {
                confirmActionCallback();
            }
            confirmActionCallback = null;
        }

        // Confirm button inside custom modal
        document.getElementById('btnConfirmAction').onclick = function() {
            closeConfirmModal(true);
        };

        // Clear History
        async function triggerClearHistory() {
            if (!firebaseEnabled || !currentUser) return;
            openConfirmModal("Haqiqatan ham barcha yechilgan testlar tarixini butunlay o'chirmoqchisiz?", async () => {
                const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
                try {
                    showToast("Tarix o'chirilmoqda...", "info");
                    for (let item of globalHistoryList) {
                        const docRef = db.doc(`artifacts/${appId}/users/${currentUser.uid}/history/${item.docId}`);
                        await docRef.delete();
                    }
                    showToast("Tarix tozalandi!", "success");
                } catch (err) {
                    console.error("Error clearing history: ", err);
                }
            });
        }

        // UI toggles for Saved tab
        function toggleSavedTab(tab) {
            const templatesBtn = document.getElementById('tabBtn-templates');
            const historyBtn = document.getElementById('tabBtn-history');
            const templatesContent = document.getElementById('tabContent-templates');
            const historyContent = document.getElementById('tabContent-history');

            if (tab === 'templates') {
                templatesBtn.className = "border-b-2 border-indigo-600 text-indigo-600 py-2.5 px-4 text-xs sm:text-sm font-bold flex items-center space-x-2";
                historyBtn.className = "border-b-2 border-transparent text-slate-500 hover:text-slate-800 py-2.5 px-4 text-xs sm:text-sm font-bold flex items-center space-x-2";
                templatesContent.classList.remove('hidden');
                historyContent.classList.add('hidden');
            } else {
                historyBtn.className = "border-b-2 border-indigo-600 text-indigo-600 py-2.5 px-4 text-xs sm:text-sm font-bold flex items-center space-x-2";
                templatesBtn.className = "border-b-2 border-transparent text-slate-500 hover:text-slate-800 py-2.5 px-4 text-xs sm:text-sm font-bold flex items-center space-x-2";
                historyContent.classList.remove('hidden');
                templatesContent.classList.add('hidden');
            }
        }
        window.toggleSavedTab = toggleSavedTab;

        // Render Saved Templates list
        function renderTemplatesUI(list) {
            const container = document.getElementById('savedTemplatesGrid');
            if (list.length === 0) {
                container.innerHTML = `
                    <div class="col-span-full text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs space-y-2">
                        <i data-lucide="folder-open" class="w-8 h-8 mx-auto text-slate-300"></i>
                        <p>Siz tomondan hali hech qanday test saqlanmagan.</p>
                        <p class="text-[10px]">Yangi test yaratish bo'limida savollar qo'shib, "Bulutga saqlash" tugmasini bosing.</p>
                    </div>
                `;
                lucide.createIcons();
                return;
            }

            container.innerHTML = '';
            list.forEach((item) => {
                const card = document.createElement('div');
                card.className = "bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow";
                card.innerHTML = `
                    <div class="space-y-1">
                        <span class="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full">${item.category}</span>
                        <h4 class="font-bold text-slate-800 text-sm mt-1">${item.title}</h4>
                        <p class="text-[10px] text-slate-400">${item.questions.length} ta savoldan iborat</p>
                    </div>
                    <div class="flex items-center justify-between pt-2 border-t border-slate-100">
                        <button onclick="deleteSavedQuiz('${item.docId}')" class="text-rose-600 hover:text-rose-700 text-xs font-semibold flex items-center space-x-1">
                            <i data-lucide="trash" class="w-3.5 h-3.5"></i>
                            <span>O'chirish</span>
                        </button>
                        <button onclick="startSavedQuiz('${item.docId}')" class="text-indigo-600 hover:text-indigo-700 font-bold text-xs flex items-center space-x-1">
                            <span>Boshlash</span>
                            <i data-lucide="play" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                `;
                container.appendChild(card);
            });
            lucide.createIcons();
        }

        // Play saved quiz template
        function startSavedQuiz(docId) {
            const quiz = globalTemplatesList.find(q => q.docId === docId);
            if (quiz) {
                startQuiz(JSON.parse(JSON.stringify(quiz)));
            }
        }

        // Delete saved template trigger
        function deleteSavedQuiz(docId) {
            openConfirmModal("Haqiqatan ham ushbu testni bulutdan butunlay o'chirmoqchisiz?", () => {
                deleteSavedTemplate(docId);
            });
        }

        // Render History Panel UI
        function renderHistoryUI(list) {
            const container = document.getElementById('historyListContainer');
            const clearBtn = document.getElementById('btnClearHistory');

            if (list.length === 0) {
                clearBtn.style.display = 'none';
                container.innerHTML = `
                    <div class="col-span-full text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs space-y-2">
                        <i data-lucide="award" class="w-8 h-8 mx-auto text-slate-300"></i>
                        <p>Hozircha hech qanday test yechilmagan.</p>
                    </div>
                `;
                lucide.createIcons();
                return;
            }

            clearBtn.style.display = 'flex';
            container.innerHTML = '';
            
            list.forEach((item) => {
                const dateObj = new Date(item.date);
                const formattedDate = dateObj.toLocaleDateString('uz-UZ') + " " + dateObj.toLocaleTimeString('uz-UZ', {hour: '2-digit', minute:'2-digit'});
                
                const card = document.createElement('div');
                card.className = "p-4 rounded-xl border border-slate-200 bg-white flex flex-col justify-between hover:border-indigo-100 transition-all text-xs space-y-2 shadow-sm";
                card.innerHTML = `
                    <div class="flex items-start justify-between gap-2 font-bold text-slate-800">
                        <span class="truncate text-sm">${item.title}</span>
                        <span class="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded text-xs shrink-0">${item.percentage}%</span>
                    </div>
                    <div class="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-50">
                        <span>${item.correctAnswers} / ${item.totalQuestions} to'g'ri</span>
                        <span>${formattedDate}</span>
                    </div>
                `;
                container.appendChild(card);
            });
            lucide.createIcons();
        }

        // Navigation
        function goToScreen(screenId) {
            currentScreen = screenId;
            document.querySelectorAll('main > section').forEach(section => section.classList.add('hidden'));
            document.getElementById(`screen-${screenId}`).classList.remove('hidden');

            // Reset navbar highlighting
            document.querySelectorAll('.nav-btn').forEach(btn => {
                btn.className = "nav-btn px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-indigo-600 hover:bg-slate-50 transition-all flex items-center space-x-1.5";
            });
            document.querySelectorAll('.md\\:hidden button').forEach(btn => {
                btn.className = "flex flex-col items-center text-slate-400 hover:text-indigo-600";
            });

            // Highlight active desktop/mobile tab
            if (screenId === 'home' || screenId === 'create' || screenId === 'saved') {
                const targetBtn = document.getElementById(`nav-${screenId}`);
                if (targetBtn) {
                    targetBtn.className = "nav-btn px-4 py-2 rounded-xl text-sm font-semibold text-indigo-600 bg-indigo-50 transition-all flex items-center space-x-1.5";
                }
                const targetMob = document.getElementById(`mob-nav-${screenId}`);
                if (targetMob) {
                    targetMob.className = "flex flex-col items-center text-indigo-600";
                }
            }

            if (screenId === 'home' || screenId === 'results' || screenId === 'create' || screenId === 'saved') {
                clearInterval(timerInterval);
            }
        }

        // Drop / Upload
        function handleDrop(e) {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) processFile(file);
        }

        function triggerFileInput() {
            document.getElementById('fileInput').click();
        }

        function handleFileUpload(e) {
            const file = e.target.files[0];
            if (file) processFile(file);
        }

        // Red Flash trigger function (Ekranni 2 soniyaga qizartirish)
        function triggerRedFlash() {
            const overlay = document.getElementById('flashOverlay');
            if (overlay) {
                overlay.classList.remove('opacity-0');
                overlay.classList.add('opacity-100');
                setTimeout(() => {
                    overlay.classList.remove('opacity-100');
                    overlay.classList.add('opacity-0');
                }, 2000);
            }
        }

        // Close Cheat Detection modal view
        function closeCheatModal() {
            document.getElementById('cheatModal').classList.add('hidden');
            document.getElementById('cheatModal').classList.remove('flex');
        }

        function processFile(file) {
            const reader = new FileReader();
            const extension = file.name.split('.').pop().toLowerCase();

            reader.onload = function(event) {
                const text = event.target.result;
                if (extension === 'json') {
                    try {
                        const parsed = JSON.parse(text);
                        if (parsed.questions && Array.isArray(parsed.questions)) {
                            currentQuiz = {
                                title: parsed.title || file.name.replace('.json', ''),
                                category: parsed.category || 'Yuklangan',
                                questions: parsed.questions
                            };
                            showToast("Test yuklandi!", "success");
                            startQuiz(currentQuiz);
                        } else {
                            showToast("Xato: JSON faylda savollar yo'q.", "error");
                        }
                    } catch (err) {
                        showToast("Xato: JSON noto'g'ri formatda.", "error");
                    }
                } else if (extension === 'txt') {
                    const parsedQuestions = parseAiken(text);
                    if (parsedQuestions.length > 0) {
                        currentQuiz = {
                            title: file.name.replace('.txt', ''),
                            category: "Aiken TXT",
                            questions: parsedQuestions
                        };
                        showToast(`Yuklandi: ${parsedQuestions.length} ta savol!`, "success");
                        startQuiz(currentQuiz);
                    } else {
                        showToast("Aiken formatida test topilmadi.", "error");
                    }
                }
            };
            reader.readAsText(file);
        }

        function parsePasteText() {
            const rawText = document.getElementById('pasteTextArea').value.trim();
            if (!rawText) {
                showToast("Matn maydoni bo'sh.", "error");
                return;
            }

            const parsedQuestions = parseAiken(rawText);
            if (parsedQuestions.length > 0) {
                currentQuiz = {
                    title: "Matndan o'qilgan test",
                    category: "Tezkor",
                    questions: parsedQuestions
                };
                showToast(`${parsedQuestions.length} ta savol yuklandi!`, "success");
                startQuiz(currentQuiz);
            } else {
                showToast("Formatni tekshiring.", "error");
            }
        }

        // Aiken TXT parser
        function parseAiken(text) {
            const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
            const questions = [];
            let currentQuestion = null;

            for (let line of lines) {
                const uppercaseLine = line.toUpperCase();
                if (uppercaseLine.startsWith("ANSWER:") || uppercaseLine.startsWith("JAVOB:")) {
                    if (currentQuestion) {
                        const splitted = line.split(":");
                        if (splitted.length > 1) {
                            const ansChar = splitted[1].trim().toUpperCase();
                            const index = ansChar.charCodeAt(0) - 65; 
                            if (index >= 0 && index < currentQuestion.options.length) {
                                currentQuestion.correctAnswer = index;
                            } else {
                                currentQuestion.correctAnswer = 0;
                            }
                            questions.push(currentQuestion);
                            currentQuestion = null;
                        }
                    }
                } else if (/^[A-E][)..-]\s+/i.test(line)) {
                    if (currentQuestion) {
                        const optionText = line.replace(/^[A-E][)..-]\s+/i, '').trim();
                        currentQuestion.options.push(optionText);
                    }
                } else {
                    if (currentQuestion) {
                        currentQuestion.correctAnswer = 0;
                        questions.push(currentQuestion);
                    }
                    currentQuestion = {
                        question: line,
                        options: [],
                        correctAnswer: 0
                    };
                }
            }

            if (currentQuestion) {
                currentQuestion.correctAnswer = 0;
                questions.push(currentQuestion);
            }

            return questions;
        }

        function loadDemoTest(key) {
            if (demoTests[key]) {
                startQuiz(JSON.parse(JSON.stringify(demoTests[key])));
            }
        }

        // Quiz Engine (Har bitta savolga 1 minutdan umumiy vaqt sozlash)
        function startQuiz(quiz) {
            currentQuiz = quiz;
            currentQuestionIndex = 0;
            warningCount = 0; // Anti-cheat warnings nollash
            userAnswers = Array(currentQuiz.questions.length).fill(null);
            
            document.getElementById('warningDisplay').innerText = warningCount;
            goToScreen('quiz');
            setupQuizTimer();
            renderQuizQuestions(); // Savollarni bitta qutida render qilish
        }

        function setupQuizTimer() {
            clearInterval(timerInterval);
            timeRemaining = currentQuiz.questions.length * 60;
            updateTimerDisplay();

            timerInterval = setInterval(() => {
                timeRemaining--;
                updateTimerDisplay();

                const timerWrapper = document.getElementById('quizTimerWrapper');
                if (timeRemaining <= 60) {
                    timerWrapper.className = "text-xs font-bold text-rose-600 flex items-center space-x-1";
                } else {
                    timerWrapper.className = "text-xs font-bold text-indigo-600 flex items-center space-x-1";
                }

                if (timeRemaining <= 0) {
                    clearInterval(timerInterval);
                    finishQuiz(true);
                }
            }, 1000);
        }

        function updateTimerDisplay() {
            const minutes = Math.floor(timeRemaining / 60).toString().padStart(2, '0');
            const seconds = (timeRemaining % 60).toString().padStart(2, '0');
            document.getElementById('quizTimerText').innerText = `${minutes}:${seconds}`;
        }

        // --- BARCHA SAVOLLARNI BITTA QUTIDA RENDER QILISH ---
        function renderQuizQuestions() {
            const container = document.getElementById('quizQuestionsContainer');
            container.innerHTML = '';

            document.getElementById('quizQuestionCategory').innerText = currentQuiz.category.toUpperCase();

            currentQuiz.questions.forEach((question, qIdx) => {
                const qDiv = document.createElement('div');
                qDiv.id = `quiz-q-${qIdx}`;
                qDiv.className = "space-y-4 pt-6 pb-6 border-b border-slate-100 last:border-b-0 last:pb-0 scroll-mt-4";
                if(qIdx === 0) {
                    qDiv.className = "space-y-4 pb-6 border-b border-slate-100 scroll-mt-4";
                }

                // Savol sarlavhasi
                const header = document.createElement('div');
                header.className = "flex items-start space-x-3";
                header.innerHTML = `
                    <span class="w-6 h-6 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">${qIdx + 1}</span>
                    <h4 class="text-sm sm:text-base font-bold text-slate-800 leading-snug">${question.question}</h4>
                `;
                qDiv.appendChild(header);

                // Variantlar qutisi
                const optsDiv = document.createElement('div');
                optsDiv.className = "space-y-2 pl-9";
                optsDiv.id = `quiz-q-options-${qIdx}`;

                question.options.forEach((opt, optIdx) => {
                    const optLetter = String.fromCharCode(65 + optIdx);
                    const isSelected = userAnswers[qIdx] === optIdx;

                    const btn = document.createElement('button');
                    btn.id = `opt-btn-${qIdx}-${optIdx}`;
                    btn.onclick = () => selectOption(qIdx, optIdx);
                    btn.className = `w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between group text-xs sm:text-sm ${
                        isSelected 
                        ? 'border-indigo-600 bg-indigo-50/40 text-indigo-900 font-semibold' 
                        : 'border-slate-100 hover:border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm'
                    }`;

                    btn.innerHTML = `
                        <div class="flex items-center space-x-3">
                            <span class="w-6 h-6 rounded-md ${
                                isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                            } flex items-center justify-center font-bold text-[10px] transition-colors">
                                ${optLetter}
                            </span>
                            <span>${opt}</span>
                        </div>
                    `;
                    optsDiv.appendChild(btn);
                });

                qDiv.appendChild(optsDiv);
                container.appendChild(qDiv);
            });

            updateQuizProgressAndNav();
        }

        // Variant tanlanganda ishlaydigan logika
        function selectOption(qIdx, optIdx) {
            userAnswers[qIdx] = optIdx;

            // Faqat o'sha tanlangan savol variantlarining ranglarini yangilash (Scroll joyidan o'zgarmasligi uchun)
            const question = currentQuiz.questions[qIdx];
            question.options.forEach((_, idx) => {
                const btn = document.getElementById(`opt-btn-${qIdx}-${idx}`);
                if (btn) {
                    const isSelected = idx === optIdx;
                    btn.className = `w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between group text-xs sm:text-sm ${
                        isSelected 
                        ? 'border-indigo-600 bg-indigo-50/40 text-indigo-900 font-semibold' 
                        : 'border-slate-100 hover:border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm'
                    }`;
                    const badge = btn.querySelector('span');
                    if (badge) {
                        badge.className = `w-6 h-6 rounded-md ${
                            isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                        } flex items-center justify-center font-bold text-[10px] transition-colors`;
                    }
                }
            });

            updateQuizProgressAndNav();
        }

        // Tepadagi status va xaritani yangilash
        function updateQuizProgressAndNav() {
            const total = currentQuiz.questions.length;
            const answeredCount = userAnswers.filter(ans => ans !== null).length;

            // Bajarilganlik ko'rsatkichi
            document.getElementById('quizProgressText').innerText = `${answeredCount} / ${total} bajarildi`;

            // Savollar xaritasi raqamlarini yangilash
            const navGrid = document.getElementById('quizNavigationGrid');
            navGrid.innerHTML = '';
            currentQuiz.questions.forEach((_, idx) => {
                const btn = document.createElement('button');
                btn.innerText = idx + 1;
                btn.onclick = () => {
                    // Bosilganda o'sha savolga silliq aylantirish (smooth scroll)
                    const targetQ = document.getElementById(`quiz-q-${idx}`);
                    if (targetQ) {
                        targetQ.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                };

                let btnClass = "w-8 h-8 rounded-lg font-bold text-xs transition-all flex items-center justify-center ";
                if (userAnswers[idx] !== null) {
                    btnClass += "bg-emerald-500 text-white shadow-sm shadow-emerald-100 scale-105";
                } else {
                    btnClass += "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200";
                }
                btn.className = btnClass;
                navGrid.appendChild(btn);
            });
        }

        // Testni yakunlash tugmasi bosilgandagi ogohlantirish modalini chiqarish
        function triggerFinishQuiz() {
            const total = currentQuiz.questions.length;
            const answeredCount = userAnswers.filter(ans => ans !== null).length;
            
            if (answeredCount < total) {
                openConfirmModal(`Siz hali barcha savollarga javob bermadingiz (${answeredCount}/${total}). Baribir testni yakunlashni tasdiqlaysizmi?`, () => {
                    finishQuiz();
                });
            } else {
                openConfirmModal("Testni yakunlashni tasdiqlaysizmi?", () => {
                    finishQuiz();
                });
            }
        }
        window.triggerFinishQuiz = triggerFinishQuiz;

        function prevQuestion() {
            if (currentQuestionIndex > 0) {
                currentQuestionIndex -= 1;
                const target = document.getElementById(`quiz-q-${currentQuestionIndex}`);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            }
        }
        window.prevQuestion = prevQuestion;

        function nextQuestion() {
            if (currentQuestionIndex < currentQuiz.questions.length - 1) {
                currentQuestionIndex += 1;
                const target = document.getElementById(`quiz-q-${currentQuestionIndex}`);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            }
        }
        window.nextQuestion = nextQuestion;

        function clearHistory() {
            triggerClearHistory();
        }
        window.clearHistory = clearHistory;

        function finishQuiz(autoFinish = false, cheated = false) {
            clearInterval(timerInterval);

            let correctCount = 0;
            if (!cheated) {
                currentQuiz.questions.forEach((q, idx) => {
                    if (userAnswers[idx] === q.correctAnswer) {
                        correctCount++;
                    }
                });
            }

            const total = currentQuiz.questions.length;
            const scorePercent = cheated ? 0 : (total > 0 ? Math.round((correctCount / total) * 100) : 0);

            document.getElementById('resultPercentage').innerText = `${scorePercent}%`;
            
            if (cheated) {
                document.getElementById('resultScoreText').innerText = "Boshqa saytdan javobni olma! Qoidalar buzildi.";
            } else {
                document.getElementById('resultScoreText').innerText = `${correctCount} / ${total} ta to'g'ri`;
            }
            
            // Chetlashtirilganda vizual blokni qizil rangga o'tkazish
            const gradientBox = document.getElementById('resultGradientBox');
            if (cheated) {
                gradientBox.className = "bg-gradient-to-br from-rose-600 to-red-700 p-8 text-white flex flex-col items-center justify-center text-center space-y-4 animate-pulse";
            } else {
                gradientBox.className = "bg-gradient-to-br from-indigo-600 to-violet-600 p-8 text-white flex flex-col items-center justify-center text-center space-y-4";
            }

            const badge = document.getElementById('resultStatusBadge');
            if (cheated) {
                badge.innerText = "CHETLASHTIRILDI";
                badge.className = "bg-white text-rose-700 font-bold px-3 py-1 rounded-full text-[10px]";
            } else if (scorePercent >= 85) {
                badge.innerText = "A'LO";
                badge.className = "bg-emerald-500 text-white font-bold px-3 py-1 rounded-full text-[10px]";
            } else if (scorePercent >= 60) {
                badge.innerText = "YAXSHI";
                badge.className = "bg-indigo-500 text-white font-bold px-3 py-1 rounded-full text-[10px]";
            } else {
                badge.innerText = "YOMON";
                badge.className = "bg-rose-500 text-white font-bold px-3 py-1 rounded-full text-[10px]";
            }

            document.getElementById('statTotalQuestions').innerText = total;
            document.getElementById('statCorrectAnswers').innerText = cheated ? 0 : correctCount;
            document.getElementById('statWrongAnswers').innerText = cheated ? total : total - correctCount;

            const analysisContainer = document.getElementById('resultsAnalysisList');
            analysisContainer.innerHTML = '';

            currentQuiz.questions.forEach((q, idx) => {
                const isUserCorrect = cheated ? false : (userAnswers[idx] === q.correctAnswer);
                const statusColor = isUserCorrect ? 'border-emerald-100 bg-emerald-50/10' : 'border-rose-100 bg-rose-50/10';
                const statusBadge = isUserCorrect 
                    ? '<span class="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">To\'g\'ri</span>'
                    : '<span class="bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Xato</span>';

                const card = document.createElement('div');
                card.className = `p-4 rounded-xl border ${statusColor} space-y-2`;
                
                let optionsHtml = '';
                q.options.forEach((opt, optIdx) => {
                    let optClass = 'text-slate-500';
                    if (optIdx === q.correctAnswer) {
                        optClass = 'text-emerald-700 font-bold';
                    } else if (optIdx === userAnswers[idx] && !isUserCorrect) {
                        optClass = 'text-rose-700 font-bold line-through';
                    }

                    optionsHtml += `
                        <div class="text-xs py-0.5 ${optClass}">
                            ${String.fromCharCode(65 + optIdx)}) ${opt}
                        </div>
                    `;
                });

                card.innerHTML = `
                    <div class="flex items-start justify-between gap-2">
                        <h4 class="font-bold text-slate-800 text-xs">${idx + 1}. ${q.question}</h4>
                        ${statusBadge}
                    </div>
                    <div class="pt-2 border-t border-slate-100/50">
                        ${optionsHtml}
                    </div>
                `;
                analysisContainer.appendChild(card);
            });

            const restartBtn = document.getElementById('btnRestartQuizOption');
            if (cheated) {
                restartBtn.style.display = "none";
            } else {
                restartBtn.style.display = "inline-flex";
            }

            // Save attempt to history in cloud database
            saveAttemptToHistory({
                title: currentQuiz.title,
                category: cheated ? `${currentQuiz.category} (Chetlashtirildi)` : currentQuiz.category,
                totalQuestions: total,
                correctAnswers: cheated ? 0 : correctCount,
                percentage: scorePercent,
                date: new Date().toISOString()
            });

            goToScreen('results');
            if (cheated) {
                showToast("Siz qoidalarni buzgansiz va testdan chetlashtirildingiz!", "error");
            } else if (autoFinish) {
                showToast("Vaqtingiz tugadi va test yakunlandi!", "error");
            } else {
                showToast("Test muvaffaqiyatli yakunlandi!", "success");
            }
        }

        function restartCurrentQuiz() {
            startQuiz(currentQuiz);
        }

        // Hozir yechilgan testni JSON sifatida eksport qilish funktsiyasi
        function exportCurrentQuizJson() {
            if (!currentQuiz || !currentQuiz.questions || currentQuiz.questions.length === 0) {
                showToast("Saqlash uchun faol test mavjud emas.", "error");
                return;
            }
            const data = {
                title: currentQuiz.title,
                category: currentQuiz.category,
                questions: currentQuiz.questions
            };
            const jsonStr = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonStr], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `${currentQuiz.title.toLowerCase().replace(/\s+/g, '_')}_test.json`;
            link.click();
            
            URL.revokeObjectURL(url);
            showToast("Test muvaffaqiyatli saqlandi!", "success");
        }

        // --- CREATOR HANDLERS ---
        function renderEditorOptions(options = ["", "", "", ""], correctIndex = 0) {
            const container = document.getElementById('editorOptionsContainer');
            container.innerHTML = '';

            options.forEach((opt, idx) => {
                const optLetter = String.fromCharCode(65 + idx);
                const isCorrect = correctIndex === idx;

                const row = document.createElement('div');
                row.className = "flex items-center space-x-2";
                row.innerHTML = `
                    <input type="radio" name="creatorCorrectAnswer" value="${idx}" ${isCorrect ? 'checked' : ''} class="w-4 h-4 text-indigo-600 focus:ring-indigo-500 border-slate-300">
                    <span class="font-bold text-slate-500 text-xs">${optLetter}</span>
                    <input type="text" value="${opt}" class="editor-option-input flex-grow border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none" placeholder="Variantni kiriting...">
                    ${options.length > 2 ? `
                        <button onclick="removeEditorOptionField(${idx})" class="text-rose-500 hover:text-rose-700">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                    ` : ''}
                `;
                container.appendChild(row);
            });
            lucide.createIcons();
        }

        function addEditorOptionField() {
            const currentInputs = Array.from(document.querySelectorAll('.editor-option-input')).map(input => input.value);
            const currentCorrect = parseInt(document.querySelector('input[name="creatorCorrectAnswer"]:checked')?.value || 0);

            if (currentInputs.length >= 6) {
                showToast("Ko'pida 6 ta variant bo'lishi mumkin.", "error");
                return;
            }

            currentInputs.push("");
            renderEditorOptions(currentInputs, currentCorrect);
        }

        function removeEditorOptionField(index) {
            const currentInputs = Array.from(document.querySelectorAll('.editor-option-input')).map(input => input.value);
            let currentCorrect = parseInt(document.querySelector('input[name="creatorCorrectAnswer"]:checked')?.value || 0);

            currentInputs.splice(index, 1);
            if (currentCorrect >= currentInputs.length) {
                currentCorrect = 0;
            }

            renderEditorOptions(currentInputs, currentCorrect);
        }

        function resetEditorForm() {
            document.getElementById('tempQuestionText').value = "";
            renderEditorOptions(["", "", "", ""], 0);
            currentlyEditingIndex = null;
            document.getElementById('editorQuestionIndex').innerText = tempQuestions.length + 1;
            document.getElementById('btnSaveQuestionText').innerText = "Savolni qo'shish";
            document.getElementById('btnCancelEdit').classList.add('hidden');
        }

        function saveQuestionToMemory() {
            const qText = document.getElementById('tempQuestionText').value.trim();
            const optionInputs = Array.from(document.querySelectorAll('.editor-option-input'));
            const options = optionInputs.map(input => input.value.trim()).filter(v => v.length > 0);
            const correctChecked = document.querySelector('input[name="creatorCorrectAnswer"]:checked');

            if (!qText) {
                showToast("Savol matnini kiriting.", "error");
                return;
            }

            if (options.length < 2) {
                showToast("Kamida 2 ta variant kiriting.", "error");
                return;
            }

            const correctAnswerIndex = correctChecked ? parseInt(correctChecked.value) : 0;

            const questionObj = {
                question: qText,
                options: options,
                correctAnswer: correctAnswerIndex >= options.length ? 0 : correctAnswerIndex
            };

            if (currentlyEditingIndex !== null) {
                tempQuestions[currentlyEditingIndex] = questionObj;
                showToast("Savol yangilandi!", "success");
            } else {
                tempQuestions.push(questionObj);
                showToast("Savol qo'shildi!", "success");
            }

            resetEditorForm();
            updateCreatedQuestionsList();
        }

        function updateCreatedQuestionsList() {
            const listContainer = document.getElementById('createdQuestionsList');
            const countBadge = document.getElementById('createdQuestionsCount');
            
            countBadge.innerText = `${tempQuestions.length} ta`;

            if (tempQuestions.length === 0) {
                listContainer.innerHTML = `<p class="text-center py-8 text-slate-400 text-xs">Hozircha savollar yo'q.</p>`;
                return;
            }

            listContainer.innerHTML = '';
            tempQuestions.forEach((q, idx) => {
                const item = document.createElement('div');
                item.className = "p-2 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between text-xs";
                item.innerHTML = `
                    <div class="flex-grow min-w-0 pr-2">
                        <p class="font-bold text-slate-700 truncate">${idx + 1}. ${q.question}</p>
                    </div>
                    <div class="flex items-center space-x-1 shrink-0">
                        <button onclick="editQuestionInline(${idx})" class="p-1 text-slate-500 hover:text-indigo-600 rounded">
                            <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
                        </button>
                        <button onclick="deleteQuestionInline(${idx})" class="p-1 text-slate-500 hover:text-rose-600 rounded">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                `;
                listContainer.appendChild(item);
            });
            lucide.createIcons();
        }

        // Edit question
        function editQuestionInline(index) {
            const q = tempQuestions[index];
            currentlyEditingIndex = index;

            document.getElementById('tempQuestionText').value = q.question;
            renderEditorOptions(q.options, q.correctAnswer);

            document.getElementById('editorQuestionIndex').innerText = index + 1;
            document.getElementById('btnSaveQuestionText').innerText = "O'zgarishlarni saqlash";
            document.getElementById('btnCancelEdit').classList.remove('hidden');
        }

        function cancelQuestionEdit() {
            resetEditorForm();
        }

        function deleteQuestionInline(index) {
            tempQuestions.splice(index, 1);
            if (currentlyEditingIndex === index) {
                resetEditorForm();
            }
            updateCreatedQuestionsList();
        }

        function saveAndStartQuiz() {
            const title = document.getElementById('quizTitleInput').value.trim() || "Mening Yangi Testim";
            const category = document.getElementById('quizCategoryInput').value.trim() || "Mustaqil Test";

            if (tempQuestions.length === 0) {
                showToast("Kamida bitta savol kiriting.", "error");
                return;
            }

            currentQuiz = {
                title: title,
                category: category,
                questions: tempQuestions
            };

            showToast("Test tayyor!", "success");
            startQuiz(currentQuiz);
        }

        function exportQuizAsJson() {
            const title = document.getElementById('quizTitleInput').value.trim() || "Mening Yangi Testim";
            const category = document.getElementById('quizCategoryInput').value.trim() || "Mustaqil Test";

            if (tempQuestions.length === 0) {
                showToast("Eksport qilish uchun savol yo'q.", "error");
                return;
            }

            const data = {
                title: title,
                category: category,
                questions: tempQuestions
            };

            const jsonStr = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonStr], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `${title.toLowerCase().replace(/\s+/g, '_')}_test.json`;
            link.click();
            
            URL.revokeObjectURL(url);
            showToast("Fayl yuklab olindi!", "success");
        }

        function showToast(message, type = "info") {
            const toast = document.getElementById('toast');
            const text = document.getElementById('toastText');
            text.innerText = message;

            if (type === 'success') {
                toast.className = "fixed bottom-5 right-5 bg-emerald-600 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2 transform transition-all duration-300 z-50 opacity-100 translate-y-0";
            } else if (type === 'error') {
                toast.className = "fixed bottom-5 right-5 bg-rose-600 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2 transform transition-all duration-300 z-50 opacity-100 translate-y-0";
            } else {
                toast.className = "fixed bottom-5 right-5 bg-slate-800 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2 transform transition-all duration-300 z-50 opacity-100 translate-y-0";
            }

            setTimeout(() => {
                toast.className = "fixed bottom-5 right-5 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2 transform translate-y-20 opacity-0 transition-all duration-300 z-50";
            }, 2500);
        }

        // --- ANTI-CHEAT ENGINE ---
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && currentScreen === 'quiz') {
                warningCount++;
                document.getElementById('warningDisplay').innerText = warningCount;
                
                // Screen flashes red for 2 seconds
                triggerRedFlash();
                
                if (warningCount === 1) {
                    showToast("Diqqat! Test paytida boshqa oynaga o'tish taqiqlanadi! Ogohlantirish: 1/3", "error");
                } else if (warningCount === 2) {
                    showToast("Diqqat! Ogohlantirish: 2/3. Yana bir marta o'tsangiz test avtomatik to'xtatiladi!", "error");
                } else if (warningCount >= 3) {
                    // Chetlatilganlik modalini ko'rsatish
                    const cheatModal = document.getElementById('cheatModal');
                    if (cheatModal) {
                        cheatModal.classList.remove('hidden');
                        cheatModal.classList.add('flex');
                    }
                    finishQuiz(false, true); // cheated = true
                }
            }
        });

        // --- MAP FUNCTIONS TO WINDOW SO THEY ARE CALLABLE FROM INLINE ONCLICK (HTML) ---
        window.goToScreen = goToScreen;
        window.triggerFileInput = triggerFileInput;
        window.handleFileUpload = handleFileUpload;
        window.handleDrop = handleDrop;
        window.parsePasteText = parsePasteText;
        window.loadDemoTest = loadDemoTest;
        window.prevQuestion = prevQuestion;
        window.nextQuestion = nextQuestion;
        window.finishQuiz = finishQuiz;
        window.restartCurrentQuiz = restartCurrentQuiz;
        window.addEditorOptionField = addEditorOptionField;
        window.removeEditorOptionField = removeEditorOptionField;
        window.resetEditorForm = resetEditorForm;
        window.saveQuestionToMemory = saveQuestionToMemory;
        window.editQuestionInline = editQuestionInline;
        window.cancelQuestionEdit = cancelQuestionEdit;
        window.deleteQuestionInline = deleteQuestionInline;
        window.saveAndStartQuiz = saveAndStartQuiz;
        window.exportQuizAsJson = exportQuizAsJson;
        window.clearHistory = clearHistory;
        window.exportCurrentQuizJson = exportCurrentQuizJson;
        window.toggleSavedTab = toggleSavedTab;
        window.saveQuizToCloud = saveQuizToCloud;
        window.startSavedQuiz = startSavedQuiz;
        window.deleteSavedQuiz = deleteSavedQuiz;
        window.triggerClearHistory = triggerClearHistory;
        window.closeConfirmModal = closeConfirmModal;
        window.closeCheatModal = closeCheatModal;
        window.triggerFinishQuiz = triggerFinishQuiz;
        window.selectOption = selectOption;

        // Run setup on load
        initFirebase();
    
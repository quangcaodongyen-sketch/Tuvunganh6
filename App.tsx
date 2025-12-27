
import React, { useState, useRef, useEffect } from 'react';
import { Question } from './types';
import { VOCAB_POOL } from './constants';
import { beautifyPortrait, generateQuestionImage } from './services/geminiService';

const SHUFFLE = <T,>(arr: T[], count: number): T[] => {
  return [...arr].sort(() => Math.random() - 0.5).slice(0, count);
};

const SOUNDS = {
  correct: "https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3",
  wrong: "https://assets.mixkit.co/active_storage/sfx/2955/2955-preview.mp3",
  final: "https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3"
};

const PRAISE_MESSAGES = [
  "Rất xuất sắc! 🏆",
  "Tư duy rất tốt! 🧠✨",
  "Thầy rất tự hào về em! 😎",
  "Đúng rồi, em làm rất tốt! 🎓",
  "Một câu trả lời hoàn hảo! 👏"
];

const ENCOURAGE_MESSAGES = [
  "Rất tiếc, hãy xem lại từ này nhé! 🎈",
  "Gần đúng rồi, cố gắng lên em! 💪",
  "Chúng ta hãy cùng ôn lại từ này! 📖",
  "Đừng nản lòng, câu sau sẽ tốt hơn! 🌈"
];

const App: React.FC = () => {
  const [phase, setPhase] = useState<'REG' | 'PHOTO' | 'QUIZ' | 'CERT'>('REG');
  const [userName, setUserName] = useState('');
  const [userClass, setUserClass] = useState('');
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [processedPhoto, setProcessedPhoto] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<'NONE' | 'CORRECT' | 'WRONG'>('NONE');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [timeLeft, setTimeLeft] = useState(2400); 

  const [qImage, setQImage] = useState<string | null>(null);
  const [isImgLoading, setIsImgLoading] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (phase === 'QUIZ' && timeLeft > 0) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setPhase('CERT');
            playSound('final');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  useEffect(() => {
    if (phase === 'QUIZ' && questions[currentIdx]) {
      loadQuestionImage();
    }
  }, [currentIdx, phase]);

  const loadQuestionImage = async () => {
    setQImage(null);
    setIsImgLoading(true);
    const q = questions[currentIdx];
    const prompt = q.emoji ? q.question + " " + q.options[q.correctAnswer] : q.question;
    const img = await generateQuestionImage(prompt);
    setQImage(img);
    setIsImgLoading(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const playSound = (type: keyof typeof SOUNDS) => {
    if (audioRef.current) {
      audioRef.current.src = SOUNDS[type];
      audioRef.current.play().catch(() => {});
    }
  };

  const startQuiz = () => {
    const combined = SHUFFLE(VOCAB_POOL, 50);
    setQuestions(combined);
    setTimeLeft(2400);
    setPhase('QUIZ');
    setCurrentIdx(0);
    setScore(0);
    setFeedback('NONE');
  };

  const handleAnswer = (idx: number) => {
    if (feedback !== 'NONE') return;
    const isCorrect = idx === questions[currentIdx].correctAnswer;
    if (isCorrect) {
      setScore(s => s + 1);
      setFeedback('CORRECT');
      setFeedbackMsg(PRAISE_MESSAGES[Math.floor(Math.random() * PRAISE_MESSAGES.length)]);
      playSound('correct');
      // @ts-ignore
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    } else {
      setFeedback('WRONG');
      setFeedbackMsg(ENCOURAGE_MESSAGES[Math.floor(Math.random() * ENCOURAGE_MESSAGES.length)]);
      playSound('wrong');
    }
    setTimeout(() => {
      if (currentIdx < questions.length - 1) {
        setCurrentIdx(i => i + 1);
        setFeedback('NONE');
      } else {
        setPhase('CERT');
        playSound('final');
      }
    }, 2500); 
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const data = event.target?.result as string;
        setUserPhoto(data);
        setProcessedPhoto(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBeautify = async () => {
    if (!userPhoto) return;
    setIsProcessing(true);
    const result = await beautifyPortrait(userPhoto);
    setProcessedPhoto(result);
    setIsProcessing(false);
  };

  const downloadCert = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#fdfcf0';
    ctx.fillRect(0, 0, 1200, 800);
    
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 40;
    ctx.strokeRect(30, 30, 1140, 740);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.strokeRect(70, 70, 1060, 660);

    const finalPhoto = processedPhoto || userPhoto;
    if (finalPhoto) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        ctx.save();
        ctx.fillStyle = 'white';
        ctx.fillRect(860, 110, 240, 310);
        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 8;
        ctx.strokeRect(860, 110, 240, 310);
        ctx.drawImage(img, 875, 125, 210, 280);
        ctx.restore();
        continueDrawing();
      };
      img.src = finalPhoto;
    } else {
      continueDrawing();
    }

    function continueDrawing() {
      if (!ctx) return;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1e3a8a';
      ctx.font = 'bold 85px "Playfair Display"';
      ctx.fillText('GIẤY KHEN DANH DỰ', 550, 200);

      ctx.font = 'italic 26px "Quicksand"';
      ctx.fillStyle = '#059669';
      ctx.fillText('Vinh danh học sinh hoàn thành xuất sắc khoá ôn tập Từ vựng Anh 6', 550, 260);

      ctx.fillStyle = '#b91c1c';
      ctx.font = 'bold 70px "Quicksand"';
      ctx.fillText(userName.toUpperCase(), 550, 380);

      ctx.fillStyle = '#4b5563';
      ctx.font = 'bold 40px "Quicksand"';
      ctx.fillText(`Lớp: ${userClass}`, 550, 450);

      const finalScore = Math.round((score/questions.length)*10);
      ctx.font = 'bold 55px "Quicksand"';
      ctx.fillStyle = '#1e3a8a';
      ctx.fillText(`KẾT QUẢ: ${score}/50 CÂU ĐÚNG (${finalScore} điểm)`, 550, 560);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#374151';
      ctx.font = 'bold 22px "Quicksand"';
      ctx.fillText('GIÁO VIÊN BỘ MÔN', 1100, 650);
      ctx.font = '55px "Dancing Script"';
      ctx.fillStyle = '#1e3a8a';
      ctx.fillText('Đinh Văn Thành', 1100, 715);

      const link = document.createElement('a');
      link.download = `GiayKhen_Anh6_${userName}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-4 md:p-8 font-sans selection:bg-indigo-100 selection:text-indigo-900 overflow-x-hidden relative">
      {/* Bright & Colorful Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-200/40 blur-[100px] rounded-full"></div>
        <div className="absolute bottom-[0%] right-[-10%] w-[50%] h-[50%] bg-pink-200/40 blur-[100px] rounded-full animate-pulse"></div>
        <div className="absolute top-[30%] right-[10%] w-[20%] h-[20%] bg-yellow-100/60 blur-[60px] rounded-full"></div>
      </div>

      <audio ref={audioRef} />

      {phase === 'REG' && (
        <div className="w-full max-w-lg z-10 animate-in fade-in zoom-in-95 duration-700">
          <div className="bg-white/80 backdrop-blur-3xl p-8 md:p-12 rounded-[4rem] shadow-[0_32px_64px_-12px_rgba(79,70,229,0.15)] border border-white relative overflow-hidden text-center">
            
            <div className="relative z-10">
              <div className="inline-flex items-center justify-center w-24 h-24 md:w-32 md:h-32 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-[2.5rem] shadow-xl mb-8 transform hover:scale-105 transition-transform duration-500">
                <span className="text-5xl md:text-7xl drop-shadow-lg">✨</span>
              </div>
              
              <h1 className="text-4xl md:text-6xl font-black text-slate-800 mb-4 tracking-tighter uppercase leading-none">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-pink-600">Siêu nhớ</span><br/>Từ vựng
              </h1>
              
              <p className="text-slate-400 font-bold text-xs md:text-sm uppercase tracking-[0.3em] mb-10">
                Tiếng Anh 6 • Global Success
              </p>

              <div className="space-y-5 mb-10">
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Họ và tên học sinh" 
                    className="w-full px-8 py-5 bg-white border-2 border-slate-100 rounded-[2rem] font-bold text-slate-800 placeholder:text-slate-300 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all outline-none text-center" 
                    value={userName} 
                    onChange={e => setUserName(e.target.value)} 
                  />
                </div>
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Lớp học (Ví dụ: 6A1)" 
                    className="w-full px-8 py-5 bg-white border-2 border-slate-100 rounded-[2rem] font-bold text-slate-800 placeholder:text-slate-300 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all outline-none text-center" 
                    value={userClass} 
                    onChange={e => setUserClass(e.target.value)} 
                  />
                </div>
              </div>

              <button 
                disabled={!userName || !userClass} 
                onClick={() => setPhase('PHOTO')} 
                className="group relative w-full overflow-hidden bg-indigo-600 text-white py-6 rounded-[2rem] font-black shadow-2xl shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-20 uppercase tracking-widest text-lg md:text-xl"
              >
                Khám phá ngay 🚀
              </button>

              <div className="mt-12 opacity-50">
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">Hệ thống bởi Thầy Đinh Văn Thành</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {phase === 'PHOTO' && (
        <div className="w-full max-w-sm bg-white p-8 rounded-[3.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] text-center animate-in zoom-in-95 duration-500 z-10 border border-slate-50">
          <h2 className="text-2xl font-black text-slate-800 mb-6 uppercase tracking-tight">Cá nhân hóa Giấy Khen 👨‍🎓</h2>
          <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
          
          {!userPhoto ? (
            <button onClick={() => fileInputRef.current?.click()} className="w-full py-24 bg-slate-50 text-indigo-500 rounded-[3rem] border-4 border-dashed border-slate-200 flex flex-col items-center gap-6 hover:bg-slate-100 transition-all active:scale-95 group" >
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <span className="text-5xl">📷</span>
              </div>
              <span className="font-black text-xs uppercase tracking-widest text-slate-400">Tải ảnh chân dung của em</span>
            </button>
          ) : (
            <div className="space-y-6">
              <div className="relative rounded-[2.5rem] overflow-hidden shadow-2xl border-[10px] border-white aspect-[3/4] w-56 mx-auto bg-slate-50">
                <img src={processedPhoto || userPhoto} className="w-full h-full object-cover" />
                {isProcessing && (
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-indigo-600">
                    <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <span className="font-black text-[10px] uppercase tracking-widest text-center">AI đang tạo ảnh thẻ chuyên nghiệp...</span>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => fileInputRef.current?.click()} className="p-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase">Đổi ảnh</button>
                <button onClick={handleBeautify} disabled={isProcessing} className="p-4 bg-indigo-100 text-indigo-700 rounded-2xl font-black text-xs uppercase shadow-sm active:scale-95">Làm đẹp AI ✨</button>
              </div>
              <button onClick={startQuiz} className="w-full py-6 rounded-3xl font-black text-xl shadow-2xl shadow-indigo-100 active:scale-95 uppercase tracking-widest transition-all bg-indigo-600 text-white" > Sẵn sàng 🚀 </button>
            </div>
          )}
        </div>
      )}

      {phase === 'QUIZ' && questions[currentIdx] && (
        <div className="w-full max-w-md md:max-w-2xl animate-in slide-in-from-bottom-5 duration-500 z-10 px-2">
           <div className="flex justify-between items-center mb-5 px-6 py-5 bg-white shadow-xl shadow-slate-200/50 rounded-[2.5rem] border border-slate-50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-2xl shadow-inner">⏰</div>
                  <span className={`font-black text-2xl text-slate-700 ${timeLeft < 60 ? 'text-red-500 animate-pulse' : ''}`}>{formatTime(timeLeft)}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black text-indigo-400 uppercase block tracking-widest mb-1">{questions[currentIdx].unit}</span>
                  <span className="text-2xl font-black text-slate-800">Câu {currentIdx + 1}<span className="text-slate-300 text-lg">/50</span></span>
                </div>
           </div>
           
           <div className="bg-white rounded-[4rem] shadow-[0_40px_80px_-15px_rgba(0,0,0,0.05)] overflow-hidden border-b-[20px] border-slate-100 relative">
                <div className="h-4 bg-slate-50 w-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-700" style={{width: `${((currentIdx+1)/questions.length)*100}%`}} />
                </div>
                
                <div className="p-8 md:p-14">
                    <div className="mb-10 text-center">
                        {isImgLoading ? (
                          <div className="w-56 h-56 md:w-64 md:h-64 bg-slate-50 rounded-[3.5rem] mx-auto mb-10 flex flex-col items-center justify-center animate-pulse border-4 border-dashed border-indigo-50">
                            <div className="w-10 h-10 border-4 border-indigo-300 border-t-transparent rounded-full animate-spin mb-4"></div>
                            <span className="text-[10px] font-black text-indigo-200 tracking-widest uppercase">AI Đang minh họa...</span>
                          </div>
                        ) : qImage ? (
                          <img src={qImage} className="w-56 h-56 md:w-64 md:h-64 object-cover rounded-[3.5rem] mx-auto mb-10 shadow-2xl border-8 border-white animate-in zoom-in-90 duration-700" />
                        ) : questions[currentIdx].emoji ? (
                          <div className="text-9xl mb-10 animate-bounce-slow drop-shadow-sm select-none">{questions[currentIdx].emoji}</div>
                        ) : null}
                        <h3 className="text-2xl md:text-4xl font-black text-slate-800 leading-tight tracking-tight px-4"> {questions[currentIdx].question} </h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {questions[currentIdx].options.map((opt, i) => {
                            const isCorrect = i === questions[currentIdx].correctAnswer;
                            const colors = [
                              "bg-indigo-50 border-indigo-100 text-indigo-900 hover:bg-indigo-100",
                              "bg-purple-50 border-purple-100 text-purple-900 hover:bg-purple-100",
                              "bg-sky-50 border-sky-100 text-sky-900 hover:bg-sky-100",
                              "bg-pink-50 border-pink-100 text-pink-900 hover:bg-pink-100"
                            ];
                            const labelColors = ["bg-indigo-500", "bg-purple-500", "bg-sky-500", "bg-pink-500"];

                            let btnStyle = `w-full p-6 text-left rounded-[2.2rem] border-4 font-black transition-all flex items-center gap-5 shadow-sm active:scale-95 `;
                            if (feedback === 'NONE') btnStyle += colors[i % colors.length];
                            else if (isCorrect) btnStyle += "border-emerald-500 bg-emerald-100 text-emerald-900 animate-correct shadow-xl";
                            else btnStyle += "border-slate-50 bg-white opacity-40 blur-[1px]";

                            return (
                                <button key={i} onClick={() => handleAnswer(i)} disabled={feedback !== 'NONE'} className={btnStyle}>
                                    <span className={`w-14 h-14 min-w-[3.5rem] rounded-2xl flex items-center justify-center text-xl font-black text-white shadow-lg ${feedback === 'NONE' ? labelColors[i % labelColors.length] : isCorrect ? 'bg-emerald-600' : 'bg-slate-300'}`}> {String.fromCharCode(65+i)} </span>
                                    <span className="text-lg md:text-xl">{opt}</span>
                                </button>
                            );
                        })}
                    </div>

                    {feedback !== 'NONE' && (
                        <div className={`mt-10 p-8 rounded-[3rem] animate-in zoom-in-95 border-4 shadow-xl ${feedback === 'CORRECT' ? 'bg-emerald-50 border-emerald-100 text-emerald-900' : 'bg-rose-50 border-rose-100 text-rose-900'}`}>
                            <div className="flex items-center gap-5 mb-3">
                                <span className="text-5xl">{feedback === 'CORRECT' ? '🏆' : '📚'}</span>
                                <p className="font-black text-2xl md:text-3xl">{feedbackMsg}</p>
                            </div>
                            <p className="text-lg font-bold opacity-80 leading-relaxed italic ml-16">"{questions[currentIdx].explanation}"</p>
                        </div>
                    )}
                </div>
           </div>
        </div>
      )}

      {phase === 'CERT' && (
        <div className="w-full flex flex-col items-center justify-center animate-in fade-in py-10 pb-40 px-4 z-10">
           <div className="text-center mb-12">
                <div className="inline-block px-12 py-5 bg-gradient-to-r from-yellow-400 to-orange-500 text-white rounded-full font-black text-2xl shadow-xl animate-bounce mb-8 uppercase tracking-widest">HOÀN THÀNH! 🏆</div>
                <h2 className="text-5xl md:text-7xl font-black text-slate-800 mb-4 tracking-tighter">XUẤT SẮC!</h2>
                <p className="text-slate-400 font-bold text-xl">Thầy Thành chúc mừng em đã vượt qua 50 câu hỏi.</p>
           </div>
           
           <div className="w-full max-w-md bg-white rounded-[4rem] border-[20px] border-slate-900 p-12 shadow-[0_40px_80px_-15px_rgba(0,0,0,0.1)] relative mb-16 overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-slate-50 rounded-full -mr-24 -mt-24 opacity-50"></div>
                
                <div className="text-center mb-12 relative">
                    <h1 className="text-5xl font-black text-slate-900 cert-font uppercase tracking-tighter">BẢNG VÀNG</h1>
                    <div className="h-1.5 w-24 bg-indigo-100 mx-auto mt-4 rounded-full"></div>
                </div>
                
                <div className="flex gap-8 items-center mb-14">
                    <div className="flex-1">
                        <h2 className="text-4xl font-black text-rose-600 mb-2 leading-tight uppercase tracking-tight">{userName}</h2>
                        <p className="text-xl font-bold text-slate-400 mb-8 tracking-widest">LỚP: {userClass}</p>
                        <div className="bg-indigo-50 p-6 rounded-[2.5rem] border-2 border-indigo-100 shadow-inner flex flex-col items-center">
                            <p className="text-8xl font-black text-indigo-600 leading-none">{score}</p>
                            <p className="text-xs font-black text-indigo-300 uppercase mt-4 tracking-widest">Câu đúng / 50</p>
                        </div>
                    </div>
                    <div className="shrink-0 bg-white p-2 shadow-xl border-4 border-slate-50 rotate-3 rounded-[2rem]">
                        <img src={processedPhoto || userPhoto || ""} className="w-32 aspect-[3/4] object-cover rounded-[1.5rem]" />
                    </div>
                </div>

                <div className="flex justify-between items-end">
                    <div className="w-28 h-28 border-8 border-slate-100 rounded-full flex items-center justify-center text-[10px] font-black text-slate-300 -rotate-12 uppercase text-center font-mono">Master<br/>Vocab</div>
                    <div className="text-right">
                        <p className="sig-font text-6xl text-slate-900 opacity-90 -mb-2">Đinh Văn Thành</p>
                        <p className="font-black text-slate-800 border-t-2 border-slate-100 pt-3 text-xs uppercase tracking-widest">Thầy Đinh Văn Thành</p>
                    </div>
                </div>
           </div>

           <div className="w-full max-w-sm space-y-5 px-4">
                <button onClick={downloadCert} className="w-full bg-emerald-500 text-white py-6 rounded-[2.5rem] font-black text-2xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-4">LƯU GIẤY KHEN 📥</button>
                <button onClick={startQuiz} className="w-full bg-indigo-600 text-white py-6 rounded-[2.5rem] font-black text-2xl shadow-xl active:scale-95 transition-all flex items-center justify-center gap-4">HỌC LẠI ⚔️</button>
                <button onClick={() => window.location.reload()} className="w-full bg-slate-100 text-slate-400 py-5 rounded-[2rem] font-black text-sm active:scale-95 border-2 border-slate-200 mt-6 uppercase tracking-widest">Quay lại trang chủ</button>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;

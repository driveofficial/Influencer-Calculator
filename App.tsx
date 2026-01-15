import React, { useState, useEffect } from 'react';
import { Calculator, Users, TrendingUp, CheckCircle2, Target, Sparkles, ShieldAlert, Zap, BarChart4, AlertTriangle } from 'lucide-react';

interface Metrics {
  potentialGood: number;
  potentialRisk: number;
  priceExpectMass: number;
  priceExpectMin: number;
  averageRealViews: number;
  finalRecommendedPrice: number;
  isMicro: boolean;
  penaltyType: 'none' | 'frequency' | 'inconsistency';
}

const App: React.FC = () => {
  // State for raw values
  const [followers, setFollowers] = useState<string>('');
  const [price, setPrice] = useState<string>('');

  // State for 6 recent clips
  const [recentViews, setRecentViews] = useState<string[]>(['', '', '', '', '', '']);

  // Behavioral Flags
  const [isConsistent, setIsConsistent] = useState<boolean>(false);
  const [isTooFrequent, setIsTooFrequent] = useState<boolean>(false);

  // Toggles for Visualization
  const [targetMultiplier, setTargetMultiplier] = useState<number>(10);

  // AI States
  const [aiResult, setAiResult] = useState<string>('');
  const [isLoadingAi, setIsLoadingAi] = useState<boolean>(false);
  const [_aiError, setAiError] = useState<string>('');

  // Helper for input display with commas
  const formatInput = (val: string | number): string => {
    if (!val && val !== 0) return '';
    const numVal = parseInt(val.toString().replace(/,/g, ''));
    if (isNaN(numVal)) return '';
    return numVal.toLocaleString('en-US');
  };

  const handleFollowerChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const val = e.target.value.replace(/,/g, '');
    if (!isNaN(Number(val)) || val === '') setFollowers(val);
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const val = e.target.value.replace(/,/g, '');
    if (!isNaN(Number(val)) || val === '') setPrice(val);
  };

  const handleViewChange = (index: number, value: string): void => {
    const cleanVal = value.replace(/,/g, '');
    if (!isNaN(Number(cleanVal)) || cleanVal === '') {
      const newViews = [...recentViews];
      newViews[index] = cleanVal;
      setRecentViews(newViews);
    }
  };

  // State for results
  const [metrics, setMetrics] = useState<Metrics>({
    potentialGood: 0,
    potentialRisk: 0,
    priceExpectMass: 0,
    priceExpectMin: 0,
    averageRealViews: 0,
    finalRecommendedPrice: 0,
    isMicro: false,
    penaltyType: 'none'
  });

  useEffect(() => {
    const f = parseFloat(followers) || 0;
    const p = parseFloat(price) || 0;

    // Calculate Average Views from valid inputs
    const validViews = recentViews.map(v => parseFloat(v)).filter(v => !isNaN(v) && v > 0);
    const avgViews = validViews.length > 0 ? validViews.reduce((a, b) => a + b, 0) / validViews.length : 0;

    const isMicro = f > 0 && f < 10000;

    // Price Adjustment Logic
    let priceFactor = 1.0;
    let currentPenalty: 'none' | 'frequency' | 'inconsistency' = 'none';

    // 1. Frequency Check (Highest Penalty) -> Deduct 80% (Value = 20%)
    if (isTooFrequent) {
      priceFactor = 0.20;
      currentPenalty = 'frequency';
    }
    // 2. Inconsistency Check (Medium Penalty) -> Deduct 40% (Value = 60%)
    else if (!isConsistent) {
      priceFactor = 0.60;
      currentPenalty = 'inconsistency';
    }

    // 3. Micro Influencer Adjustment
    if (isMicro) {
      priceFactor = Math.min(priceFactor, 0.20);
    }

    const adjustedPrice = p * priceFactor;

    setMetrics({
      potentialGood: f * 0.10,
      potentialRisk: f * 0.05,
      priceExpectMass: p * 100,
      priceExpectMin: p * 10,
      averageRealViews: avgViews,
      finalRecommendedPrice: adjustedPrice,
      isMicro: isMicro,
      penaltyType: currentPenalty
    });

    if (!f && !p) setAiResult('');

  }, [followers, price, recentViews, isConsistent, isTooFrequent]);

  const formatNumber = (num: number): string => num.toLocaleString('en-US', { maximumFractionDigits: 0 });

  const hasData = followers && price;
  const hasRecentViews = metrics.averageRealViews > 0;

  const currentTarget = targetMultiplier === 10 ? metrics.priceExpectMin : metrics.priceExpectMass;

  const getProgressWidth = (value: number, target: number): number => {
    if (!target) return 0;
    return Math.min((value / target) * 100, 100);
  };

  const renderInconsistencyOptions = (): React.ReactNode => {
    const p = parseFloat(price) || 0;
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4 w-full">
        <div className="bg-white p-3 rounded-2xl border border-orange-100 shadow-sm text-center">
          <div className="text-xs text-orange-500 font-bold mb-1">หัก 30% (จ่าย 70%)</div>
          <div className="text-xl font-bold text-slate-800">{formatNumber(p * 0.70)}</div>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-white p-3 rounded-2xl border-2 border-orange-300 shadow-md text-center transform scale-105">
          <div className="text-xs text-orange-600 font-bold mb-1">แนะนำ: หัก 40%</div>
          <div className="text-xl font-black text-orange-700">{formatNumber(p * 0.60)}</div>
        </div>
        <div className="bg-white p-3 rounded-2xl border border-orange-100 shadow-sm text-center">
          <div className="text-xs text-orange-500 font-bold mb-1">หัก 50% (จ่าย 50%)</div>
          <div className="text-xl font-bold text-slate-800">{formatNumber(p * 0.50)}</div>
        </div>
      </div>
    );
  };

  // --- GEMINI API ---
  const generateAIAnalysis = async (): Promise<void> => {
    if (!hasData) return;
    setIsLoadingAi(true);
    setAiError('');
    setAiResult('');
    const apiKey = "";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
    const promptText = `Act as a Senior Influencer Marketing Strategist. Analyze these stats in Thai language. Data: Followers: ${formatNumber(metrics.potentialGood * 10)}, Price: ${formatNumber(parseFloat(price) || 0)}, Behavior: ${isConsistent ? 'Consistent' : 'Inconsistent'}, Warning: ${isTooFrequent ? 'Too Frequent' : 'Normal'}, Micro: ${metrics.isMicro}, Avg Views: ${hasRecentViews ? formatNumber(metrics.averageRealViews) : 'N/A'}, Target: ${formatNumber(metrics.priceExpectMin)}. Provide Verdict, Negotiation Strategy, Risk Warning.`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
      });
      if (!response.ok) throw new Error('AI Service Unavailable');
      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) setAiResult(text); else throw new Error('No analysis generated');
    } catch (error) { console.error(error); setAiError('AI ไม่สามารถทำงานได้ในขณะนี้'); } finally { setIsLoadingAi(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="flex items-center gap-4 mb-1">
            <div className="relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-rose-500 to-red-600 rounded-2xl blur opacity-30"></div>
              <img
                src="https://scontent.fnak2-1.fna.fbcdn.net/v/t39.30808-6/522651049_122099910866957458_4001999877295882479_n.jpg?_nc_cat=110&ccb=1-7&_nc_sid=6ee11a&_nc_ohc=zAfiBbd5w0cQ7kNvwHVzrvV&_nc_oc=Admdcao-uzefCE7L7x0d7QNj-Lhz3k0IpZ2_jrbVugYx3MloHPteqF4f3wu9ozYRhco&_nc_zt=23&_nc_ht=scontent.fnak2-1.fna&_nc_gid=zwxyee7stIQmMNAA78qlrA&oh=00_AfqLkBd2icjJ9mBtsZqCXfd1ugVXcz9tnJtTTLtxguaxbQ&oe=696D1B42"
                alt="Drive Influencer Logo"
                className="relative w-14 h-14 md:w-16 md:h-16 rounded-2xl shadow-lg object-cover border-2 border-white bg-white"
                onError={(e) => { (e.target as HTMLImageElement).src = 'https://placehold.co/150x150/dc2626/ffffff?text=DRIVE'; }}
              />
            </div>

            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight leading-none">
                Drive Influencer <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-600 to-red-500">Calculator</span>
              </h1>
              <p className="text-slate-500 text-xs md:text-sm font-medium mt-1">คำนวณเรทการ์ดอินฟลูเอนเซอร์ไดร์ฟ</p>
            </div>
          </div>
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full text-[10px] md:text-xs font-bold bg-white border border-slate-200 text-slate-600 uppercase tracking-widest shadow-sm whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              ระบบพร้อมใช้งาน v8.3
            </span>
          </div>
        </header>

        <div className="grid lg:grid-cols-12 gap-8">

          {/* LEFT: Inputs */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                <Target className="w-5 h-5 text-rose-500" />
                กำหนดตัวแปร
              </h2>

              <div className="space-y-6">
                {/* Followers */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">จำนวนผู้ติดตาม</label>
                  <div className="relative group">
                    <input
                      type="text"
                      value={formatInput(followers)}
                      onChange={handleFollowerChange}
                      placeholder="0"
                      className="block w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl text-lg font-bold text-slate-800 focus:outline-none focus:border-rose-500 focus:bg-white transition-all shadow-inner"
                    />
                  </div>
                  {/* Standard Views Display */}
                  {followers && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="bg-green-50 p-2 rounded-xl text-center border border-green-100">
                        <span className="text-[10px] text-slate-500 font-bold block">10% (ปกติ)</span>
                        <span className="text-sm font-bold text-green-700">{formatNumber(metrics.potentialGood)}</span>
                      </div>
                      <div className="bg-rose-50 p-2 rounded-xl text-center border border-slate-100">
                        <span className="text-[10px] text-slate-500 font-bold block">5% (ขั้นต่ำ)</span>
                        <span className="text-sm font-bold text-rose-600">{formatNumber(metrics.potentialRisk)}</span>
                      </div>
                    </div>
                  )}
                  {/* Micro Warning */}
                  {metrics.isMicro && followers && (
                    <div className="mt-2 text-xs font-medium text-amber-600 bg-amber-50 px-3 py-1 rounded-lg border border-amber-100 flex items-center gap-1 animate-pulse">
                      <AlertTriangle className="w-3 h-3" /> ผู้ติดตามน้อยกว่า 10,000 (หักลบ 80%)
                    </div>
                  )}
                </div>

                {/* Price */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">ราคาที่เสนอ</label>
                  <input
                    type="text"
                    value={formatInput(price)}
                    onChange={handlePriceChange}
                    placeholder="0"
                    className="block w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl text-lg font-bold text-slate-800 focus:outline-none focus:border-rose-500 focus:bg-white transition-all shadow-inner"
                  />
                </div>

                <div className="h-px bg-slate-100 w-full my-4"></div>

                {/* Behavior */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-3">พฤติกรรม</label>
                  <div className="space-y-3">
                    <label className={`flex items-center justify-between p-3 rounded-xl border-2 cursor-pointer transition-all ${isConsistent ? 'border-emerald-500 bg-emerald-50/50' : 'border-slate-100 hover:border-slate-200'}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${isConsistent ? 'bg-emerald-500 border-emerald-500' : 'bg-white border-slate-300'}`}>
                          {isConsistent && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <span className="text-sm font-semibold text-slate-700">ลงคลิปสม่ำเสมอ</span>
                      </div>
                      <input type="checkbox" className="hidden" checked={isConsistent} onChange={() => setIsConsistent(!isConsistent)} />
                    </label>

                    <label className={`flex items-center justify-between p-3 rounded-xl border-2 cursor-pointer transition-all ${isTooFrequent ? 'border-rose-500 bg-rose-50/50' : 'border-slate-100 hover:border-slate-200'}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${isTooFrequent ? 'bg-rose-500 border-rose-500' : 'bg-white border-slate-300'}`}>
                          {isTooFrequent && <Zap className="w-3.5 h-3.5 text-white fill-current" />}
                        </div>
                        <span className="text-sm font-semibold text-slate-700">ลงคลิปถี่เกินไป</span>
                      </div>
                      <input type="checkbox" className="hidden" checked={isTooFrequent} onChange={() => setIsTooFrequent(!isTooFrequent)} />
                    </label>
                  </div>
                </div>

                {/* Recent Clips */}
                <div className="pt-4 border-t border-slate-100">
                  <label className="flex items-center justify-between mb-3 text-xs font-bold text-slate-500 uppercase">
                    ยอดวิว 6 คลิปย้อนหลัง
                    {hasRecentViews && <span className="bg-slate-800 text-white px-2 py-0.5 rounded text-[10px]">AVG: {formatNumber(metrics.averageRealViews)}</span>}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {recentViews.map((view, idx) => (
                      <input
                        key={idx}
                        type="text"
                        value={formatInput(view)}
                        onChange={(e) => handleViewChange(idx, e.target.value)}
                        placeholder={`คลิปที่ ${idx + 1}`}
                        className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-100 rounded-lg focus:ring-2 focus:ring-rose-200 outline-none text-center font-semibold text-slate-700"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Dashboard */}
          <div className="lg:col-span-8 space-y-6">

            {hasData ? (
              <>
                {/* Stats Cards - Grid Layout */}
                <div className="grid md:grid-cols-2 gap-4">

                  {/* Card 2: Actual Performance */}
                  <div className="relative group">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-orange-400 to-red-500 rounded-2xl opacity-0 group-hover:opacity-20 transition duration-500"></div>
                    <div className="relative bg-white p-6 rounded-2xl shadow-xl border border-slate-100 overflow-hidden min-h-[140px]">
                      <div className="relative z-10">
                        <h3 className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-2">ประสิทธิภาพจริง (ACTUAL)</h3>
                        <div className="text-3xl md:text-4xl font-black text-slate-800 tracking-tight mb-4">
                          {hasRecentViews ? formatNumber(metrics.averageRealViews) : '-'}
                        </div>
                        <div className="inline-block bg-slate-100 text-slate-500 text-xs font-bold px-3 py-1 rounded-lg">
                          ยอดวิวเฉลี่ยต่อคลิป
                        </div>
                      </div>
                      {/* Big Icon */}
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-orange-100 opacity-50 md:opacity-100">
                        <BarChart4 size={80} />
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Price Target (Dark) */}
                  <div className="relative group">
                    <div className="relative bg-slate-900 p-6 rounded-2xl shadow-xl overflow-hidden min-h-[140px]">
                      <div className="relative z-10">
                        <h3 className="text-slate-400 text-sm font-bold uppercase tracking-wider mb-2">จุดคุ้มทุน (KPI)</h3>
                        <div className="text-3xl md:text-4xl font-black text-white tracking-tight mb-4 flex items-baseline flex-wrap">
                          {formatNumber(metrics.priceExpectMin)} <span className="text-emerald-500 text-lg md:text-xl font-bold ml-1">+</span>
                        </div>
                        <div className="inline-block bg-slate-800 text-emerald-400 text-xs font-bold px-3 py-1 rounded-lg border border-slate-700">
                          ขั้นต่ำ 10 วิว / 1 บาท
                        </div>
                      </div>
                      {/* Big Icon */}
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-800 opacity-50 md:opacity-100">
                        <Target size={80} />
                      </div>
                    </div>
                  </div>

                </div>

                {/* Analysis Section */}
                <div className="bg-white rounded-[2rem] shadow-xl border border-slate-200 overflow-hidden mt-6">
                  <div className="p-6 md:p-8 pb-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                      <h3 className="text-lg md:text-xl font-bold text-slate-900 flex items-center gap-2">
                        <TrendingUp className="text-rose-600 w-6 h-6" /> ผลการวิเคราะห์
                      </h3>

                      {/* Toggles */}
                      <div className="flex bg-slate-100 rounded-xl p-1 self-start sm:self-auto">
                        <button
                          onClick={() => setTargetMultiplier(10)}
                          className={`px-3 md:px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${targetMultiplier === 10 ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
                        >
                          x10 (ขั้นต่ำ)
                        </button>
                        <button
                          onClick={() => setTargetMultiplier(100)}
                          className={`px-3 md:px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${targetMultiplier === 100 ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-500'}`}
                        >
                          x100 (แมส)
                        </button>
                      </div>
                    </div>

                    {/* Warning Cards */}
                    <div className="space-y-4 mb-8">
                      {metrics.penaltyType === 'inconsistency' && (
                        <div className="bg-orange-50 border border-orange-100 p-5 rounded-2xl">
                          <div className="flex items-center gap-3 mb-3">
                            <AlertTriangle className="text-orange-600 w-5 h-5 flex-shrink-0" />
                            <h4 className="font-bold text-orange-900 text-sm md:text-base">แจ้งเตือน: ไม่ได้ยืนยันความสม่ำเสมอ</h4>
                          </div>
                          <p className="text-sm text-orange-800 mb-4 ml-8">ฐานคนดูอาจไม่มั่นคง ควรพิจารณาหักค่าจ้างตามความเสี่ยง:</p>
                          {renderInconsistencyOptions()}
                        </div>
                      )}
                      {isTooFrequent && (
                        <div className="bg-rose-50 border border-rose-100 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <ShieldAlert className="text-rose-600 w-5 h-5 flex-shrink-0 mt-0.5" />
                            <div>
                              <h4 className="font-bold text-rose-900 text-sm md:text-base">แจ้งเตือน: ลงคลิปถี่เกินไป</h4>
                              <p className="text-xs text-rose-700">แนะนำให้ปรับมูลค่าเหลือ 20% (หัก 80%)</p>
                            </div>
                          </div>
                          <div className="text-xl font-black text-rose-600 self-end sm:self-auto">{formatNumber(metrics.finalRecommendedPrice)}</div>
                        </div>
                      )}
                      {metrics.isMicro && (
                        <div className="bg-amber-50 border border-amber-100 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <AlertTriangle className="text-amber-600 w-5 h-5 flex-shrink-0 mt-0.5" />
                            <div>
                              <h4 className="font-bold text-amber-900 text-sm md:text-base">แจ้งเตือน: Micro Influencer</h4>
                              <p className="text-xs text-amber-700">ผู้ติดตามน้อยกว่า 10k ควรปรับมูลค่าเหลือ 20%</p>
                            </div>
                          </div>
                          <div className="text-xl font-black text-amber-700 self-end sm:self-auto">{formatNumber(metrics.finalRecommendedPrice)}</div>
                        </div>
                      )}
                    </div>

                    {/* Progress Bar 1: Actual vs Target */}
                    <div className="bg-slate-50 p-4 md:p-6 rounded-2xl border border-slate-100 relative overflow-hidden">
                      <div className="relative z-10">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-2 mb-3">
                          <span className="text-sm font-bold text-slate-600 flex items-center gap-2">
                            <BarChart4 className="w-4 h-4 text-rose-500" />
                            ยอดวิวเฉลี่ย (Actual)
                          </span>
                          <div className="text-right self-end sm:self-auto">
                            <span className={`text-xl md:text-2xl font-black ${metrics.averageRealViews >= currentTarget ? 'text-emerald-500' : 'text-slate-400'}`}>
                              {hasRecentViews ? formatNumber(metrics.averageRealViews) : '0'}
                            </span>
                            <span className="text-slate-400 text-xs mx-2">/</span>
                            <span className="text-sm font-bold text-slate-500">{formatNumber(currentTarget)} เป้าหมาย</span>
                          </div>
                        </div>
                        <div className="h-4 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-1000 ${metrics.averageRealViews >= currentTarget ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' : 'bg-gradient-to-r from-rose-500 to-orange-500'}`}
                            style={{ width: `${getProgressWidth(metrics.averageRealViews, currentTarget)}%` }}
                          ></div>
                        </div>
                      </div>
                      <div className="absolute right-0 top-0 w-32 h-32 bg-rose-100 rounded-full blur-3xl opacity-30 -mr-10 -mt-10"></div>
                    </div>

                    {/* Progress Bar 2: Actual vs Channel Potential (10%) */}
                    <div className="bg-slate-50 p-4 md:p-6 rounded-2xl border border-slate-100 relative overflow-hidden mt-4">
                      <div className="relative z-10">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-2 mb-3">
                          <span className="text-sm font-bold text-slate-600 flex items-center gap-2">
                            <Users className="w-4 h-4 text-blue-500" />
                            เข้าถึงศักยภาพ (Actual vs Potential 10%)
                          </span>
                          <div className="text-right self-end sm:self-auto">
                            <span className={`text-xl md:text-2xl font-black ${hasRecentViews && metrics.averageRealViews >= metrics.potentialGood ? 'text-blue-600' : 'text-slate-400'}`}>
                              {hasRecentViews ? formatNumber(metrics.averageRealViews) : '0'}
                            </span>
                            <span className="text-slate-400 text-xs mx-2">ทำได้จริง /</span>
                            <span className="text-sm font-bold text-slate-500">{formatNumber(metrics.potentialGood)} (ศักยภาพ 10%)</span>
                          </div>
                        </div>
                        <div className="h-4 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-1000 ${hasRecentViews && metrics.averageRealViews >= metrics.potentialGood ? 'bg-gradient-to-r from-blue-500 to-indigo-600' : 'bg-gradient-to-r from-orange-400 to-orange-500'}`}
                            style={{ width: `${Math.min((metrics.averageRealViews / Math.max(metrics.potentialGood, 1)) * 100, 100)}%` }}
                          ></div>
                        </div>
                        <div className="mt-2 text-xs text-right h-5">
                          {hasRecentViews ? (
                            metrics.averageRealViews >= metrics.potentialGood
                              ? <span className="text-blue-600 font-bold">ยอดเยี่ยม! เข้าถึงคนดูได้ตามเกณฑ์ศักยภาพ</span>
                              : <span className="text-orange-500 font-bold">เข้าถึง {((metrics.averageRealViews / Math.max(metrics.potentialGood, 1)) * 100).toFixed(1)}% ของศักยภาพช่อง</span>
                          ) : (
                            <span className="text-slate-400 italic">รอข้อมูลยอดวิว...</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* AI Button */}
                    <div className="mt-8">
                      {!aiResult && !isLoadingAi && (
                        <button
                          onClick={generateAIAnalysis}
                          className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold shadow-lg hover:shadow-xl hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
                        >
                          <Sparkles className="w-5 h-5 text-amber-300" />
                          ขอคำแนะนำจาก AI
                        </button>
                      )}
                      {isLoadingAi && (
                        <div className="w-full py-8 text-center text-slate-400 animate-pulse text-sm">กำลังวิเคราะห์ข้อมูล...</div>
                      )}
                      {aiResult && (
                        <div className="bg-slate-50 rounded-xl p-6 border border-slate-100 text-sm leading-7 text-slate-600">
                          {aiResult}
                          <button onClick={() => setAiResult('')} className="block mt-4 text-rose-600 font-bold hover:underline">วิเคราะห์ใหม่</button>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-12 bg-white rounded-[2rem] border border-slate-100 border-dashed text-slate-400">
                <Calculator className="w-12 h-12 mb-4 text-slate-200" />
                <p className="text-sm">กรอกข้อมูลให้ครบเพื่อเริ่มวิเคราะห์</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;

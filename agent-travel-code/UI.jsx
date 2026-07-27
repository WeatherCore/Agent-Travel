import React, { useState, useEffect, useRef } from 'react';
import {
    GitCompare, Brain, Wrench, Settings, Sun, Moon,
    Send, ChevronDown, ChevronRight, Terminal,
    CheckCircle2, AlertTriangle, Search, Lightbulb, Activity, Code2,
    FileJson, MessageSquare, Play, ListFilter,
    CloudSun, Landmark, Building2, Train, Calculator, Copy, Check, X, Plus,
    Eye, EyeOff, Save, RotateCcw, Plug, AlertCircle, RefreshCw, User, Loader2
} from 'lucide-react';

export default function App() {
    const [isDarkMode, setIsDarkMode] = useState(true);
    const [activeTab, setActiveTab] = useState('chat');
    const [toastConfig, setToastConfig] = useState(null);

    const showToast = (message, type = 'success') => setToastConfig({ message, type });
    const hideToast = () => setToastConfig(null);

    // Toggle theme by updating document class
    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [isDarkMode]);

    return (
        <div className={`min-h-screen flex font-sans ${isDarkMode ? 'dark' : ''}`}>
            {toastConfig && <Toast message={toastConfig.message} type={toastConfig.type} onClose={hideToast} />}
            {/* 整个应用的背景 */}
            <div className="flex w-full h-screen bg-slate-50 dark:bg-[#0F172A] text-slate-900 dark:text-slate-100 overflow-hidden transition-colors duration-200">

                {/* ================= 左侧导航栏 (固定 192px) ================= */}
                <aside className="w-[192px] flex-shrink-0 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between bg-white dark:bg-[#0F172A] transition-colors duration-200 z-10">
                    <div>
                        {/* Logo 区域 */}
                        <div className="h-16 flex items-center px-6 border-b border-slate-200 dark:border-slate-800">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7C6AF7] to-purple-600 flex items-center justify-center mr-3 shadow-lg shadow-purple-500/20">
                                <Brain size={18} className="text-white" />
                            </div>
                            <span className="font-semibold text-sm tracking-wide">Agent Demo</span>
                        </div>

                        {/* 导航菜单 */}
                        <nav className="mt-6 flex flex-col gap-1">
                            <NavItem
                                icon={MessageSquare} label="智能对话" isActive={activeTab === 'chat'}
                                onClick={() => setActiveTab('chat')}
                            />
                            <NavItem
                                icon={Brain} label="ReAct 详解" isActive={activeTab === 'react'}
                                onClick={() => setActiveTab('react')}
                            />
                            <NavItem
                                icon={Wrench} label="工具台" isActive={activeTab === 'tools'}
                                onClick={() => setActiveTab('tools')}
                            />
                        </nav>
                    </div>

                    {/* 底部设置与主题切换 */}
                    <div className="mb-6 flex flex-col gap-1">
                        <NavItem
                            icon={Settings} label="系统设置" isActive={activeTab === 'settings'}
                            onClick={() => setActiveTab('settings')}
                        />
                        <div className="px-3 mt-2">
                            <button
                                onClick={() => setIsDarkMode(!isDarkMode)}
                                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
                                <span>{isDarkMode ? '浅色模式' : '深色模式'}</span>
                            </button>
                        </div>
                    </div>
                </aside>

                {/* ================= 右侧主内容区 ================= */}
                <main className="flex-1 flex flex-col relative h-full overflow-hidden w-full bg-white dark:bg-[#0F172A]">

                    {activeTab === 'chat' ? (
                        <ChatView />
                    ) : (
                        <div className="flex-1 overflow-y-auto p-8 w-full flex flex-col items-center">
                            <div className="max-w-6xl w-full">
                                {activeTab === 'react' && <ReactView showToast={showToast} />}
                                {activeTab === 'tools' && <ToolsView showToast={showToast} />}
                                {activeTab === 'settings' && <SettingsView showToast={showToast} />}
                            </div>
                        </div>
                    )}

                </main>
            </div>
        </div>
    );
}

/* ================= 页面视图组件 ================= */

function ChatView() {
    const [messages, setMessages] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const [chatMode, setChatMode] = useState('agent'); // 'llm' | 'agent'
    const [isGenerating, setIsGenerating] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isGenerating]);

    const handleSend = (textStr) => {
        const text = typeof textStr === 'string' ? textStr : inputValue;
        if (!text.trim() || isGenerating) return;

        const newMessages = [...messages, { id: Date.now(), role: 'user', content: text }];
        setMessages(newMessages);
        setInputValue('');
        setIsGenerating(true);

        // 模拟网络延迟和生成
        setTimeout(() => {
            const isAgent = chatMode === 'agent';
            const cityMatch = text.includes('北京') ? '北京' : text.includes('成都') ? '成都' : '杭州';

            const assistantMsg = {
                id: Date.now() + 1,
                role: 'assistant',
                mode: chatMode,
                content: isAgent
                    ? `为您推荐以下${cityMatch}行程规划：\n\n第一天：市区核心景点游览与适应性休息。\n第二天：深入体验当地特色自然与人文风光。\n第三天：自由活动与特色美食打卡，准备返程。\n\n预算预估：总计约 3150 元（通过 search_attractions 等工具查询了真实参考价，已确保在预算范围内）。`
                    : `为您推荐以下${cityMatch}行程规划：\n\n第一天：市区核心景点游览。\n第二天：周边风景区游览。\n第三天：自由购物与品尝美食。\n\n预算预估：总计约 3500 元（注意：此价格为模型根据历史数据生成的预估，真实价格可能会有波动）。`
            };
            setMessages([...newMessages, assistantMsg]);
            setIsGenerating(false);
        }, 2000);
    };

    return (
        <div className="flex-1 flex flex-col w-full h-full relative">

            {/* 聊天记录列表区 */}
            <div className="flex-1 overflow-y-auto w-full scroll-smooth flex flex-col items-center">
                {messages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center w-full max-w-3xl px-6 animate-in fade-in duration-500 pt-20 pb-10">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#7C6AF7] to-purple-600 flex items-center justify-center mb-6 shadow-xl shadow-purple-500/20">
                            <MessageSquare size={32} className="text-white" />
                        </div>
                        <h1 className="text-3xl font-bold mb-10 tracking-tight text-slate-800 dark:text-slate-100">有什么可以帮忙的？</h1>

                        {/* 快捷输入标签 */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full mb-8">
                            {['3天杭州游', '北京亲子游', '成都美食之旅'].map(tag => (
                                <button
                                    key={tag}
                                    onClick={() => handleSend(`请帮我规划一个${tag}，预算适中即可。`)}
                                    className="flex flex-col items-start p-5 bg-white dark:bg-[#151E2E] border border-slate-200 dark:border-slate-800 hover:border-[#7C6AF7] dark:hover:border-[#7C6AF7] rounded-2xl transition-all shadow-sm group hover:shadow-md"
                                >
                                    <span className="text-[15px] font-bold text-slate-800 dark:text-slate-200 group-hover:text-[#7C6AF7] transition-colors mb-2">✨ {tag}</span>
                                    <span className="text-xs text-slate-500 dark:text-slate-400 text-left">点击自动输入并发送，快速体验当前模式的对话效果</span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="w-full max-w-4xl px-4 py-8 flex flex-col pb-10">
                        {messages.map(msg => <ChatMessage key={msg.id} msg={msg} />)}

                        {/* Loading 状态 */}
                        {isGenerating && (
                            <div className="flex w-full justify-start mb-6">
                                <div className="w-8 h-8 rounded-full bg-[#7C6AF7] flex items-center justify-center text-white mr-4 flex-shrink-0 mt-0.5 shadow-sm">
                                    <Brain size={16} />
                                </div>
                                <div className="py-2.5 flex items-center gap-2">
                                    <span className="w-2 h-2 bg-[#7C6AF7] rounded-full animate-bounce"></span>
                                    <span className="w-2 h-2 bg-[#7C6AF7] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                                    <span className="w-2 h-2 bg-[#7C6AF7] rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                )}
            </div>

            {/* 底部固定输入区 */}
            <div className="w-full max-w-4xl mx-auto px-4 pb-8 pt-2 shrink-0 bg-gradient-to-t from-white via-white to-transparent dark:from-[#0F172A] dark:via-[#0F172A]">
                <div className="flex flex-col relative w-full shadow-sm bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-slate-700 rounded-2xl focus-within:ring-2 focus-within:ring-[#7C6AF7]/50 focus-within:border-[#7C6AF7] transition-all overflow-hidden">

                    {/* 模式选择器 (Mode Toggle) */}
                    <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm">
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1 uppercase tracking-wider">对话模式</span>
                        <div className="flex bg-slate-200/50 dark:bg-slate-800/50 p-0.5 rounded-lg">
                            <button
                                onClick={() => setChatMode('agent')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${chatMode === 'agent'
                                        ? 'bg-white dark:bg-[#1E293B] text-[#7C6AF7] shadow-sm'
                                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                                    }`}
                            >
                                <Brain size={14} /> Agent (ReAct)
                            </button>
                            <button
                                onClick={() => setChatMode('llm')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${chatMode === 'llm'
                                        ? 'bg-white dark:bg-[#1E293B] text-blue-500 shadow-sm'
                                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                                    }`}
                            >
                                <Activity size={14} /> 原生 LLM
                            </button>
                        </div>
                    </div>

                    <div className="relative flex items-end">
                        <textarea
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend(inputValue);
                                }
                            }}
                            placeholder="发送消息..."
                            className="w-full max-h-48 min-h-[56px] py-4 pl-4 pr-16 bg-transparent border-none outline-none text-[15px] placeholder-slate-400 resize-none overflow-y-auto text-slate-800 dark:text-slate-200"
                            rows={1}
                        />
                        <button
                            onClick={() => handleSend(inputValue)}
                            disabled={!inputValue.trim() || isGenerating}
                            className={`absolute right-3 bottom-3 p-2 rounded-xl transition-all flex items-center justify-center ${inputValue.trim() && !isGenerating
                                    ? 'bg-[#7C6AF7] hover:bg-[#6855eb] text-white shadow-md'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                                }`}
                        >
                            <Send size={18} />
                        </button>
                    </div>
                </div>
                <div className="text-center mt-3 text-[11px] text-slate-400 dark:text-slate-500">
                    内容由 AI 生成，Agent 模式将调用外部工具验证数据真实性，LLM 模式可能会产生幻觉。
                </div>
            </div>

        </div>
    );
}

function ChatMessage({ msg }) {
    const [showTrace, setShowTrace] = useState(false);

    return (
        <div className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'} mb-8 group`}>
            {/* AI 头像 */}
            {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-[#7C6AF7] flex items-center justify-center text-white mr-4 flex-shrink-0 shadow-sm mt-0.5">
                    <Brain size={16} />
                </div>
            )}

            <div className={`max-w-[80%] flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>

                {/* Agent 思考过程模块 (折叠面板) */}
                {msg.role === 'assistant' && msg.mode === 'agent' && (
                    <div className="mb-3">
                        <button
                            onClick={() => setShowTrace(!showTrace)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-[#1E293B]/50 dark:hover:bg-[#1E293B] text-slate-600 dark:text-slate-300 rounded-full text-xs font-medium transition-colors border border-slate-200 dark:border-slate-700/50"
                        >
                            {showTrace ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            <Activity size={14} className="text-[#7C6AF7]" />
                            Agent 推理过程 (4步)
                        </button>
                        {showTrace && (
                            <div className="mt-3 mb-4 p-4 bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl text-xs w-full min-w-[300px]">
                                <div className="flex flex-col gap-4 border-l-2 border-slate-200 dark:border-slate-700 ml-2 pl-4 py-1">
                                    <div className="relative">
                                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-blue-500 ring-4 ring-slate-50 dark:ring-[#0F172A]"></div>
                                        <span className="text-blue-600 dark:text-blue-400 font-bold tracking-wide uppercase text-[10px] mb-0.5 block">Observe</span>
                                        <p className="text-slate-600 dark:text-slate-300">解析用户意图与约束条件</p>
                                    </div>
                                    <div className="relative">
                                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-purple-500 ring-4 ring-slate-50 dark:ring-[#0F172A]"></div>
                                        <span className="text-purple-600 dark:text-purple-400 font-bold tracking-wide uppercase text-[10px] mb-0.5 block">Think</span>
                                        <p className="text-slate-600 dark:text-slate-300">需要查询景点与价格</p>
                                    </div>
                                    <div className="relative">
                                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-orange-500 ring-4 ring-slate-50 dark:ring-[#0F172A]"></div>
                                        <span className="text-orange-600 dark:text-orange-400 font-bold tracking-wide uppercase text-[10px] mb-0.5 block">Act</span>
                                        <p className="text-slate-600 dark:text-slate-300 font-mono">tool_call: search_attractions</p>
                                    </div>
                                    <div className="relative">
                                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-slate-50 dark:ring-[#0F172A]"></div>
                                        <span className="text-emerald-600 dark:text-emerald-400 font-bold tracking-wide uppercase text-[10px] mb-0.5 block">Verify</span>
                                        <p className="text-slate-600 dark:text-slate-300">结果符合预算，生成计划</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 聊天气泡文本 */}
                <div className={`text-[15px] leading-relaxed ${msg.role === 'user'
                        ? 'bg-slate-100 dark:bg-[#2A2B32] text-slate-900 dark:text-slate-100 px-5 py-3.5 rounded-3xl'
                        : 'text-slate-800 dark:text-slate-200 py-1'
                    }`}>
                    {msg.content.split('\n').map((line, i) => (
                        <React.Fragment key={i}>
                            {line}
                            {i !== msg.content.split('\n').length - 1 && <div className="h-3"></div>}
                        </React.Fragment>
                    ))}
                </div>

                {/* Agent/LLM 状态提示角标 */}
                {msg.role === 'assistant' && (
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                        {msg.mode === 'agent' ? (
                            <span className="flex items-center gap-1 text-emerald-500"><CheckCircle2 size={12} /> ReAct Agent 生成，数据已验证</span>
                        ) : (
                            <span className="flex items-center gap-1 text-amber-500"><AlertTriangle size={12} /> 原生 LLM 预测，未验证真实性</span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

function ReactView({ showToast }) {
    const [inputText, setInputText] = useState('请帮我规划一个3天的杭州旅行，预算5000元，喜欢自然风光');
    const [maxRounds, setMaxRounds] = useState(3);
    const [model, setModel] = useState('gpt-4o');
    const [simulationState, setSimulationState] = useState('idle');
    const [expandedJson, setExpandedJson] = useState({ step1: false, step2: false, step3: false, step4: false });
    const [showHistory, setShowHistory] = useState(false);

    const handleStart = () => {
        setSimulationState('loading');
        setTimeout(() => {
            setSimulationState('done');
            setShowHistory(true); // 完成后自动展开历史记录方便教学
        }, 2000);
    };

    const toggleJson = (step) => {
        setExpandedJson(prev => ({ ...prev, [step]: !prev[step] }));
    };

    return (
        <div className="w-full flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">

            {/* 顶部控制栏 */}
            <div className="w-full mb-8 bg-white dark:bg-[#151E2E] p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <h2 className="text-2xl font-bold mb-1 tracking-tight">🧠 ReAct 推理链详解</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">深入查看 Agent 每一步的推理过程和工具调用</p>

                <div className="flex flex-col gap-4">
                    <div className="w-full relative shadow-sm rounded-lg flex items-center border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] focus-within:ring-2 focus-within:ring-[#7C6AF7]/50 focus-within:border-[#7C6AF7] transition-all">
                        <input
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder="输入你的任务..."
                            className="w-full py-3 pl-4 pr-4 bg-transparent border-none outline-none text-sm placeholder-slate-400"
                        />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <ListFilter size={16} className="text-slate-400" />
                                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">最大轮次</span>
                                <select
                                    value={maxRounds}
                                    onChange={(e) => setMaxRounds(Number(e.target.value))}
                                    className="bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs outline-none focus:border-[#7C6AF7]"
                                >
                                    {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                                </select>
                            </div>
                            <div className="flex items-center gap-2">
                                <Brain size={16} className="text-slate-400" />
                                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">模型</span>
                                <select
                                    value={model}
                                    onChange={(e) => setModel(e.target.value)}
                                    className="bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs outline-none focus:border-[#7C6AF7]"
                                >
                                    <option value="gpt-4o">gpt-4o</option>
                                    <option value="gpt-4o-mini">gpt-4o-mini</option>
                                    <option value="claude-3-5-sonnet">claude-3-5-sonnet</option>
                                </select>
                            </div>
                        </div>

                        <button
                            onClick={handleStart}
                            className="flex items-center gap-2 px-6 py-2 bg-[#7C6AF7] hover:bg-[#6855eb] text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
                        >
                            <Play size={16} fill="currentColor" />
                            开始推理
                        </button>
                    </div>
                </div>
            </div>

            {/* 主体：全宽 ReAct 时间线 */}
            {simulationState === 'idle' && (
                <EmptyState
                    icon={Activity}
                    title="等待执行追踪"
                    description="点击上方的「开始推理」按钮，查看详细的 Agent 执行过程、决策树以及 API 调用详情。"
                />
            )}

            {simulationState === 'loading' && (
                <div className="w-full bg-white dark:bg-[#151E2E] rounded-xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
                    <div className="flex items-center gap-3 mb-8">
                        <SkeletonPulse className="w-6 h-6 rounded-full" />
                        <SkeletonPulse className="w-32 h-5" />
                    </div>
                    <div className="space-y-8 pl-3 border-l-2 border-slate-100 dark:border-slate-800 ml-2">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="relative pl-6">
                                <div className="absolute -left-[13px] top-1 w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700/50 animate-pulse ring-4 ring-white dark:ring-[#151E2E]"></div>
                                <SkeletonPulse className="w-24 h-4 mb-3" />
                                <SkeletonPulse className="w-full max-w-md h-16 rounded-lg" />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {simulationState === 'done' && (
                <div className="w-full bg-white dark:bg-[#151E2E] rounded-xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
                    <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <Activity size={20} className="text-[#7C6AF7]" />
                        执行追踪 (Trace)
                    </h3>

                    <div className="pl-2 relative max-w-4xl mx-auto">
                        <div className="absolute left-[19px] top-2 bottom-0 w-[2px] bg-slate-100 dark:bg-slate-800 z-0"></div>

                        {/* Step 1: 观察 */}
                        <TimelineStep
                            icon={<Search size={14} />} color="blue" label="1. 观察环境 (Observe)"
                            content={
                                <div className="w-full">
                                    <div className="bg-slate-50 dark:bg-[#0F172A] rounded-lg p-3 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 mb-2 shadow-sm">
                                        <strong>接收任务：</strong>规划杭州3天游。<br />
                                        <strong>解析约束：</strong>预算 5000 元，偏好自然风光。
                                    </div>
                                    <button onClick={() => toggleJson('step1')} className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium">
                                        <FileJson size={14} /> {expandedJson.step1 ? '收起 JSON' : '查看原始 JSON 数据'}
                                    </button>
                                    {expandedJson.step1 && (
                                        <pre className="mt-2 p-3 bg-slate-900 text-slate-300 rounded-md text-xs font-mono overflow-x-auto shadow-inner">
                                            {`{
  "event": "observation",
  "timestamp": "2023-10-27T10:00:00Z",
  "data": {
    "user_input": "请帮我规划一个3天的杭州旅行，预算5000元，喜欢自然风光",
    "extracted_entities": {
      "location": "杭州",
      "duration_days": 3,
      "budget": 5000,
      "preferences": ["自然风光"]
    }
  }
}`}
                                        </pre>
                                    )}
                                </div>
                            }
                        />

                        {/* Step 2: 思考 */}
                        <TimelineStep
                            icon={<Lightbulb size={14} />} color="purple" label="2. 思考决策 (Think)"
                            content={
                                <div className="w-full">
                                    <p className="text-slate-700 dark:text-slate-300 text-sm mb-2 bg-purple-50 dark:bg-purple-500/10 p-3 rounded-lg border border-purple-100 dark:border-purple-500/20 shadow-sm">
                                        我需要先获取杭州符合"自然风光"标签的景点信息及真实价格，以确保行程可行且在 5000 元预算内。我将调用 <code>search_attractions</code> 工具。
                                    </p>
                                    <button onClick={() => toggleJson('step2')} className="flex items-center gap-1.5 text-xs text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 font-medium">
                                        <FileJson size={14} /> {expandedJson.step2 ? '收起 JSON' : '查看原始 JSON 数据'}
                                    </button>
                                    {expandedJson.step2 && (
                                        <pre className="mt-2 p-3 bg-slate-900 text-purple-300 rounded-md text-xs font-mono overflow-x-auto shadow-inner">
                                            {`{
  "event": "thought",
  "reasoning_trace": "Need to fetch attraction prices to ensure budget constraints. The user prefers nature, so I must filter by '自然风光'.",
  "next_action": "tool_call",
  "confidence_score": 0.95
}`}
                                        </pre>
                                    )}
                                </div>
                            }
                        />

                        {/* Step 3: 执行 (放大的工具卡片) */}
                        <TimelineStep
                            icon={<Code2 size={14} />} color="orange" label="3. 执行动作 (Act)"
                            content={
                                <div className="w-full">
                                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden mb-2 shadow-md">
                                        {/* 标题 */}
                                        <div className="bg-orange-50 dark:bg-[#2A1D18] px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                                            <div className="flex items-center gap-2 font-mono text-sm text-orange-700 dark:text-orange-400 font-semibold">
                                                <Wrench size={16} /> tool_call: search_attractions
                                            </div>
                                            <span className="text-[10px] bg-orange-200 dark:bg-orange-900/50 text-orange-800 dark:text-orange-200 px-2 py-1 rounded">ID: call_aB3x9z</span>
                                        </div>
                                        {/* 参数 */}
                                        <div className="p-4 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800">
                                            <div className="text-xs text-slate-400 mb-2 uppercase tracking-wider font-bold flex items-center gap-2">
                                                <ListFilter size={14} /> Arguments (输入参数)
                                            </div>
                                            <pre className="text-sm text-slate-800 dark:text-slate-200 font-mono leading-relaxed bg-slate-50 dark:bg-[#151E2E] p-3 rounded border border-slate-100 dark:border-slate-800">
                                                {`{
  "location": "杭州",
  "tags": ["自然风光", "公园", "湖泊"],
  "sort_by": "rating",
  "limit": 5
}`}
                                            </pre>
                                        </div>
                                        {/* 结果 */}
                                        <div className="p-4 bg-emerald-50/30 dark:bg-[#0A1A12]">
                                            <div className="text-xs text-emerald-600 dark:text-emerald-500 mb-2 uppercase tracking-wider font-bold flex items-center gap-2">
                                                <CheckCircle2 size={14} /> Return Result (执行结果)
                                            </div>
                                            <pre className="text-sm text-emerald-800 dark:text-emerald-300 font-mono leading-relaxed bg-white dark:bg-[#050D09] p-3 rounded border border-emerald-100 dark:border-emerald-900/50 overflow-x-auto shadow-inner">
                                                {`[
  {"name": "西湖风景名胜区", "price": 0, "rating": 4.9, "time_needed": "0.5 days"},
  {"name": "西溪国家湿地公园", "price": 80, "rating": 4.7, "time_needed": "0.5 days"},
  {"name": "千岛湖风景区", "price": 130, "rating": 4.8, "time_needed": "1 day"}
]`}
                                            </pre>
                                        </div>
                                    </div>

                                    <button onClick={() => toggleJson('step3')} className="flex items-center gap-1.5 text-xs text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300 font-medium">
                                        <FileJson size={14} /> {expandedJson.step3 ? '收起 JSON' : '查看原始 API Request/Response'}
                                    </button>
                                    {expandedJson.step3 && (
                                        <pre className="mt-2 p-3 bg-slate-900 text-orange-300 rounded-md text-xs font-mono overflow-x-auto shadow-inner">
                                            {`{
  "request": {
    "method": "POST",
    "endpoint": "/api/v1/tools/search_attractions",
    "payload": { "location": "杭州", "tags": ["自然风光", "公园", "湖泊"], "sort_by": "rating", "limit": 5 }
  },
  "response": {
    "status": 200,
    "latency_ms": 450,
    "body": [ ... ]
  }
}`}
                                        </pre>
                                    )}
                                </div>
                            }
                        />

                        {/* Step 4: 验证 */}
                        <TimelineStep
                            icon={<CheckCircle2 size={14} />} color="green" label="4. 观察结果 (Verify)"
                            content={
                                <div className="w-full">
                                    <p className="text-emerald-700 dark:text-emerald-400 text-sm mb-2 bg-emerald-50 dark:bg-emerald-500/10 p-3 rounded-lg border border-emerald-200 dark:border-emerald-500/20 shadow-sm flex items-center gap-2">
                                        <CheckCircle2 size={16} />
                                        已成功获取自然景点数据，当前预算剩余 4790 元。信息充足，结束当前轮次，准备生成最终回复。
                                    </p>
                                    <button onClick={() => toggleJson('step4')} className="flex items-center gap-1.5 text-xs text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 font-medium">
                                        <FileJson size={14} /> {expandedJson.step4 ? '收起 JSON' : '查看原始 JSON 数据'}
                                    </button>
                                    {expandedJson.step4 && (
                                        <pre className="mt-2 p-3 bg-slate-900 text-emerald-300 rounded-md text-xs font-mono overflow-x-auto shadow-inner">
                                            {`{
  "event": "verification",
  "status": "goal_achieved",
  "budget_remaining": 4790,
  "ready_for_final_answer": true
}`}
                                        </pre>
                                    )}
                                </div>
                            }
                            isLast={true}
                        />
                    </div>
                </div>
            )}

            {/* 底部：对话历史面板（可折叠） */}
            {simulationState === 'done' && (
                <div className="w-full mt-6 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-[#151E2E] shadow-sm transition-all duration-300">
                    <button
                        onClick={() => setShowHistory(!showHistory)}
                        className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-[#1E293B] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                            <MessageSquare size={18} className="text-[#7C6AF7]" />
                            📋 完整对话历史（LLM Messages）
                            <span className="ml-2 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 text-xs rounded-full font-mono">
                                Array(5)
                            </span>
                        </div>
                        {showHistory ? <ChevronDown size={18} className="text-slate-400" /> : <ChevronRight size={18} className="text-slate-400" />}
                    </button>

                    {showHistory && (
                        <div className="p-6 bg-slate-100/50 dark:bg-[#0F172A] flex flex-col gap-4">

                            {/* System Message */}
                            <div className="flex flex-col w-full">
                                <span className="text-xs text-slate-500 font-mono mb-1 ml-1">role: system</span>
                                <div className="bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 w-full rounded-lg p-3 text-sm font-mono border border-slate-300 dark:border-slate-700 shadow-sm">
                                    你是一个专业的旅行规划助手。你可以调用外部工具来获取实时天气、景点信息和进行费用计算。请结合工具返回结果，给出最合理的规划。
                                </div>
                            </div>

                            {/* User Message */}
                            <div className="flex flex-col self-start max-w-[85%]">
                                <span className="text-xs text-blue-500 font-mono mb-1 ml-1">role: user</span>
                                <div className="bg-blue-100 dark:bg-blue-600 text-blue-900 dark:text-blue-50 rounded-2xl rounded-tl-sm p-4 text-sm shadow-sm">
                                    {inputText}
                                </div>
                            </div>

                            {/* Assistant Message (Tool Call) */}
                            <div className="flex flex-col self-end max-w-[85%] items-end">
                                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono mb-1 mr-1">role: assistant (tool_calls)</span>
                                <div className="bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100 rounded-2xl rounded-tr-sm p-4 text-sm shadow-sm font-mono w-full">
                                    <div className="text-xs text-emerald-600/70 dark:text-emerald-400/70 mb-2">{"content: null,"}</div>
                                    <div className="bg-white/50 dark:bg-black/20 p-2 rounded">
                                        <span className="font-bold">call:</span> search_attractions<br />
                                        <span className="font-bold">args:</span> {"{\"location\":\"杭州\",\"tags\":[\"自然风光\"]}..."}
                                    </div>
                                </div>
                            </div>

                            {/* Tool Message */}
                            <div className="flex flex-col self-start max-w-[85%] ml-12">
                                <div className="flex items-center gap-2 mb-1 ml-1">
                                    <span className="text-xs text-orange-500 font-mono">role: tool</span>
                                    <span className="text-[10px] text-slate-400 font-mono">name: search_attractions</span>
                                </div>
                                <div className="bg-orange-50 dark:bg-[#2A1D18] border border-orange-200 dark:border-orange-900/50 text-orange-900 dark:text-orange-200 rounded-2xl rounded-tl-sm p-4 text-sm shadow-sm font-mono overflow-x-auto w-full">
                                    [{"{\"name\": \"西湖风景名胜区\", \"price\": 0}"}, {"{\"name\": \"西溪国家湿地公园\", \"price\": 80}"}, ...]
                                </div>
                            </div>

                            {/* Assistant Message (Final Answer) */}
                            <div className="flex flex-col self-end max-w-[85%] items-end mt-2">
                                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono mb-1 mr-1">role: assistant</span>
                                <div className="bg-emerald-500 text-white rounded-2xl rounded-tr-sm p-4 text-sm shadow-sm">
                                    为您推荐以下杭州三日游行程（预算内，自然风光为主）：<br /><br />
                                    第一天：抵达杭州，游览西湖（免费）...<br />
                                    第二天：游览西溪国家湿地公园（门票80元）...
                                </div>
                            </div>

                        </div>
                    )}
                </div>
            )}

        </div>
    );
}

function ToolsView({ showToast }) {
    const [copiedId, setCopiedId] = useState(null);
    const [selectedTool, setSelectedTool] = useState(null);
    const [testParams, setTestParams] = useState({});
    const [testResult, setTestResult] = useState(null);
    const [isExecuting, setIsExecuting] = useState(false);

    // 新增：新增工具弹窗状态
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [schemaError, setSchemaError] = useState("");
    const [newToolForm, setNewToolForm] = useState({
        name: "my_custom_tool",
        desc: "这是一个自定义工具，用于...",
        schemaStr: '{\n  "properties": {\n    "query": { "type": "string", "desc": "搜索关键词" }\n  },\n  "required": ["query"]\n}'
    });

    // 新增：将工具列表转换为状态，并加入 enabled 属性
    const [toolsList, setToolsList] = useState([
        {
            id: "get_weather",
            name: "get_weather",
            desc: "查询指定城市的实时天气及未来预报",
            icon: CloudSun,
            enabled: true,
            displaySchema: "{\n  \"city\": \"string\",\n  \"date?\": \"string\"\n}",
            schema: {
                properties: {
                    city: { type: "string", desc: "城市名称，如：杭州" },
                    date: { type: "string", desc: "日期，格式：YYYY-MM-DD" }
                },
                required: ["city"]
            },
            mockRes: (p) => ({ status: "success", data: { city: p.city, temp: "24°C", condition: "晴朗", wind: "东南风 2级" } })
        },
        {
            id: "search_attractions",
            name: "search_attractions",
            desc: "搜索指定城市的旅游景点、评分及门票价格信息",
            icon: Landmark,
            enabled: true,
            displaySchema: "{\n  \"city\": \"string\",\n  \"budget?\": \"number\"\n}",
            schema: {
                properties: {
                    city: { type: "string", desc: "城市名称" },
                    budget: { type: "number", desc: "预算上限（元）" }
                },
                required: ["city"]
            },
            mockRes: (p) => ([{ name: "西湖风景名胜区", price: 0, rating: 4.9 }, { name: "灵隐寺", price: 75, rating: 4.8 }])
        },
        {
            id: "search_hotels",
            name: "search_hotels",
            desc: "搜索符合条件的酒店住宿并返回实时报价",
            icon: Building2,
            enabled: true,
            displaySchema: "{\n  \"city\": \"string\",\n  \"price_max?\": \"number\"\n}",
            schema: {
                properties: {
                    city: { type: "string", desc: "入住城市" },
                    price_max: { type: "number", desc: "最高接受价格（每晚）" }
                },
                required: ["city"]
            },
            mockRes: (p) => ({ city: p.city, hotels: [{ name: "西湖国宾馆", price: 1200, stars: 5 }, { name: "全季酒店(西湖店)", price: 350, stars: 3 }] })
        },
        {
            id: "search_transport",
            name: "search_transport",
            desc: "查询两地之间的交通方式（高铁、飞机等）及票价",
            icon: Train,
            enabled: true,
            displaySchema: "{\n  \"from_city\": \"string\",\n  \"to_city\": \"string\"\n}",
            schema: {
                properties: {
                    from_city: { type: "string", desc: "出发城市" },
                    to_city: { type: "string", desc: "到达城市" }
                },
                required: ["from_city", "to_city"]
            },
            mockRes: (p) => ({ route: `${p.from_city} -> ${p.to_city}`, options: [{ type: "高铁", duration: "1h 30m", price: 120 }, { type: "驾车", duration: "2h 15m", price: 85 }] })
        },
        {
            id: "calculate",
            name: "calculate",
            desc: "执行数学表达式计算，用于精确预算求和或换算",
            icon: Calculator,
            enabled: true,
            displaySchema: "{\n  \"expression\": \"string\"\n}",
            schema: {
                properties: {
                    expression: { type: "string", desc: "数学表达式，如: 1500+1200+800" }
                },
                required: ["expression"]
            },
            mockRes: (p) => {
                try {
                    const calculateResult = new Function('return ' + p.expression);
                    return { expression: p.expression, result: calculateResult() };
                } catch (e) {
                    return { error: "Invalid expression" };
                }
            }
        },
    ]);

    const handleCopy = (id, text) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        showToast('Schema 复制成功', 'success');
        setTimeout(() => setCopiedId(null), 2000);
    };

    const toggleToolStatus = (id) => {
        setToolsList(prev => prev.map(t => t.id === id ? { ...t, enabled: !t.enabled } : t));
    };

    const handleAddToolSubmit = () => {
        try {
            setSchemaError("");
            const parsedSchema = JSON.parse(newToolForm.schemaStr);

            if (!parsedSchema.properties) throw new Error("Schema 必须包含 properties 字段");

            // 简单生成展示用的 Schema 字符串
            const displayObj = {};
            Object.keys(parsedSchema.properties).forEach(k => {
                const isReq = parsedSchema.required?.includes(k);
                displayObj[`${k}${isReq ? '' : '?'}`] = parsedSchema.properties[k].type;
            });

            const newTool = {
                id: newToolForm.name,
                name: newToolForm.name,
                desc: newToolForm.desc,
                icon: Code2, // 默认图标
                enabled: true,
                displaySchema: JSON.stringify(displayObj, null, 2),
                schema: {
                    properties: parsedSchema.properties,
                    required: parsedSchema.required || []
                },
                mockRes: (p) => ({ status: "success", mock_message: "这是一个自定义工具的返回结果", received_params: p })
            };

            setToolsList([newTool, ...toolsList]);
            setIsAddModalOpen(false);
            // 重置表单
            setNewToolForm({
                name: "my_custom_tool",
                desc: "",
                schemaStr: '{\n  "properties": {\n    "query": { "type": "string", "desc": "搜索关键词" }\n  },\n  "required": ["query"]\n}'
            });
            showToast('工具注册成功', 'success');
        } catch (err) {
            setSchemaError(err.message || "JSON 格式错误，请检查 Schema 定义");
            showToast('注册失败，Schema 格式错误', 'error');
        }
    };

    const openTestPanel = (tool) => {
        if (!tool.enabled) return;
        setSelectedTool(tool);
        setTestParams({});
        setTestResult(null);
    };

    const closeTestPanel = () => {
        setSelectedTool(null);
    };

    const handleExecute = () => {
        setIsExecuting(true);
        setTestResult(null);
        // 模拟网络延迟
        setTimeout(() => {
            const result = selectedTool.mockRes(testParams);
            setTestResult(JSON.stringify(result, null, 2));
            setIsExecuting(false);
        }, 800);
    };

    const enabledCount = toolsList.filter(t => t.enabled).length;

    return (
        <div className="w-full max-w-5xl flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20 relative">

            {/* 顶部标题区 */}
            <div className="flex items-center justify-between mb-8 bg-white dark:bg-[#151E2E] p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div>
                    <h2 className="text-2xl font-bold mb-1 tracking-tight">🔧 工具注册表</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">查看 Agent 可以使用的所有工具，理解 Function Calling 的 JSON Schema</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="text-sm font-medium px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
                        共 <span className="text-[#7C6AF7] font-bold">{enabledCount}</span> 个工具可用
                    </div>
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-[#7C6AF7] hover:bg-[#6855eb] text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
                    >
                        <Plus size={16} /> 新增工具
                    </button>
                </div>
            </div>

            {/* 主体：工具卡片网格 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {toolsList.map((tool) => (
                    <div key={tool.id} className={`bg-white dark:bg-[#151E2E] rounded-xl border flex flex-col shadow-sm transition-all duration-300 overflow-hidden group ${tool.enabled ? 'border-slate-200 dark:border-slate-800 hover:shadow-md' : 'border-slate-200 dark:border-slate-800 opacity-60 grayscale-[30%]'}`}>

                        {/* 卡片上部：基本信息 */}
                        <div className="p-5 border-b border-slate-100 dark:border-slate-800/60 flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-lg bg-slate-100 dark:bg-[#0F172A] flex items-center justify-center border border-slate-200 dark:border-slate-700 transition-colors ${tool.enabled ? 'text-slate-600 dark:text-slate-400 group-hover:text-[#7C6AF7] group-hover:border-[#7C6AF7]/30' : 'text-slate-400 dark:text-slate-600'}`}>
                                        <tool.icon size={20} />
                                    </div>
                                    <h3 className={`font-mono text-base font-bold ${tool.enabled ? 'text-slate-800 dark:text-slate-200' : 'text-slate-500 dark:text-slate-500'}`}>
                                        {tool.name}
                                    </h3>
                                </div>

                                {/* 状态切换 Toggle 开关 */}
                                <div className="flex items-center gap-2">
                                    <span className={`text-[10px] font-bold uppercase tracking-wider ${tool.enabled ? 'text-emerald-500' : 'text-slate-400'}`}>
                                        {tool.enabled ? '已启用' : '已停用'}
                                    </span>
                                    <button
                                        onClick={() => toggleToolStatus(tool.id)}
                                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${tool.enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`}
                                    >
                                        <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${tool.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                                    </button>
                                </div>
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed min-h-[40px]">
                                {tool.desc}
                            </p>
                        </div>

                        {/* 卡片中部：Schema 展示 */}
                        <div className="p-5 bg-slate-50 dark:bg-[#0F172A] flex-1">
                            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                                <FileJson size={14} /> 参数定义 (JSON Schema)
                            </div>
                            <pre className="text-sm text-slate-700 dark:text-slate-300 font-mono bg-white dark:bg-[#151E2E] p-3 rounded-md border border-slate-200 dark:border-slate-700 shadow-inner overflow-x-auto">
                                {tool.displaySchema}
                            </pre>
                        </div>

                        {/* 卡片底部：操作按钮 */}
                        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-3 bg-white dark:bg-[#151E2E]">
                            <button
                                onClick={() => handleCopy(tool.id, tool.displaySchema)}
                                className="flex-1 flex items-center justify-center gap-2 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium rounded-lg transition-colors border border-slate-200 dark:border-slate-700"
                            >
                                {copiedId === tool.id ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                                {copiedId === tool.id ? '已复制' : '📋 复制 Schema'}
                            </button>
                            <button
                                onClick={() => openTestPanel(tool)}
                                disabled={!tool.enabled}
                                className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-colors shadow-sm
                  ${tool.enabled
                                        ? 'bg-[#7C6AF7] hover:bg-[#6855eb] text-white'
                                        : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed shadow-none'
                                    }`}
                            >
                                <Play size={16} fill={tool.enabled ? "currentColor" : "none"} className={tool.enabled ? "opacity-90" : ""} />
                                ▶️ 测试调用
                            </button>
                        </div>

                    </div>
                ))}
            </div>

            {/* 新增工具 Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-[#0F172A] w-full max-w-lg rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#151E2E]">
                            <h3 className="text-lg font-bold flex items-center gap-2 text-slate-800 dark:text-slate-200">
                                <Wrench size={18} className="text-[#7C6AF7]" />
                                注册新工具
                            </h3>
                            <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">工具名称 (Name)</label>
                                <input
                                    type="text"
                                    value={newToolForm.name}
                                    onChange={e => setNewToolForm({ ...newToolForm, name: e.target.value })}
                                    className="w-full py-2 px-3 text-sm bg-white dark:bg-[#151E2E] border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-[#7C6AF7] text-slate-800 dark:text-slate-200 font-mono"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">工具描述 (Description)</label>
                                <input
                                    type="text"
                                    value={newToolForm.desc}
                                    onChange={e => setNewToolForm({ ...newToolForm, desc: e.target.value })}
                                    placeholder="一句话描述该工具的作用..."
                                    className="w-full py-2 px-3 text-sm bg-white dark:bg-[#151E2E] border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-[#7C6AF7] text-slate-800 dark:text-slate-200"
                                />
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">参数定义 (Parameters Schema JSON)</label>
                                    {schemaError && <span className="text-xs text-red-500 font-medium">{schemaError}</span>}
                                </div>
                                <textarea
                                    value={newToolForm.schemaStr}
                                    onChange={e => {
                                        setNewToolForm({ ...newToolForm, schemaStr: e.target.value });
                                        setSchemaError("");
                                    }}
                                    className={`w-full h-32 py-2 px-3 text-xs bg-slate-50 dark:bg-[#151E2E] border rounded-lg outline-none font-mono text-slate-700 dark:text-slate-300 ${schemaError ? 'border-red-500 focus:border-red-500' : 'border-slate-300 dark:border-slate-700 focus:border-[#7C6AF7]'}`}
                                ></textarea>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#151E2E]">
                            <button
                                onClick={() => setIsAddModalOpen(false)}
                                className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            >
                                取消
                            </button>
                            <button
                                onClick={handleAddToolSubmit}
                                className="px-4 py-2 bg-[#7C6AF7] hover:bg-[#6855eb] text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
                            >
                                保存并注册
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 测试面板遮罩层 */}
            {selectedTool && (
                <div
                    className="fixed inset-0 bg-black/20 dark:bg-black/40 z-40 transition-opacity backdrop-blur-sm"
                    onClick={closeTestPanel}
                ></div>
            )}

            {/* 右侧滑出测试面板 (Drawer) */}
            <div className={`fixed top-0 right-0 h-full w-[400px] bg-white dark:bg-[#0F172A] shadow-[-10px_0_30px_rgba(0,0,0,0.15)] border-l border-slate-200 dark:border-slate-800 transition-transform duration-300 z-50 flex flex-col ${selectedTool ? 'translate-x-0' : 'translate-x-full'}`}>

                {selectedTool && (
                    <>
                        {/* Drawer 头部 */}
                        <div className="h-16 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 bg-slate-50 dark:bg-[#151E2E]">
                            <div className="flex items-center gap-2">
                                <selectedTool.icon size={18} className="text-[#7C6AF7]" />
                                <h3 className="font-bold text-slate-800 dark:text-slate-200 font-mono tracking-tight">测试 {selectedTool.name}</h3>
                            </div>
                            <button
                                onClick={closeTestPanel}
                                className="p-1.5 rounded-md text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Drawer 滚动内容 */}
                        <div className="flex-1 overflow-y-auto p-6 flex flex-col">

                            <div className="text-sm text-slate-500 dark:text-slate-400 mb-6 bg-blue-50 dark:bg-blue-500/10 p-3 rounded-lg border border-blue-100 dark:border-blue-500/20">
                                请填写下方参数以模拟 Tool API 的真实调用过程。
                            </div>

                            {/* 动态输入表单 */}
                            <div className="space-y-4 mb-6">
                                {selectedTool.schema.properties && Object.entries(selectedTool.schema.properties).map(([key, prop]) => {
                                    const isRequired = selectedTool.schema.required?.includes(key);
                                    return (
                                        <div key={key}>
                                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                                                {key}
                                                {isRequired ? <span className="text-red-500 font-bold">*</span> : <span className="text-slate-400 text-[10px] font-normal tracking-wide uppercase">(Optional)</span>}
                                            </label>
                                            <input
                                                type={prop.type === 'number' ? 'number' : 'text'}
                                                placeholder={prop.desc || ''}
                                                value={testParams[key] || ''}
                                                onChange={(e) => setTestParams({ ...testParams, [key]: prop.type === 'number' ? Number(e.target.value) : e.target.value })}
                                                className="w-full py-2 px-3 text-sm bg-white dark:bg-[#151E2E] border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-[#7C6AF7] focus:ring-2 focus:ring-[#7C6AF7]/20 transition-all text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 shadow-sm"
                                            />
                                        </div>
                                    );
                                })}
                            </div>

                            {/* 执行按钮 */}
                            <button
                                onClick={handleExecute}
                                disabled={isExecuting}
                                className={`w-full py-3 rounded-lg text-sm font-bold shadow-sm flex items-center justify-center gap-2 transition-all
                  ${isExecuting
                                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-200 dark:border-slate-700'
                                        : 'bg-[#7C6AF7] hover:bg-[#6855eb] text-white hover:shadow-md'
                                    }`}
                            >
                                {isExecuting ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} fill="currentColor" className="opacity-90" />}
                                {isExecuting ? '处理中...' : '执 行'}
                            </button>

                            {/* 结果展示区 */}
                            {testResult && (
                                <div className="mt-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-500 mb-2 flex items-center gap-1.5 uppercase tracking-wider">
                                        <CheckCircle2 size={14} /> Execution Result
                                    </div>
                                    <pre className="text-sm text-emerald-800 dark:text-emerald-300 font-mono bg-emerald-50 dark:bg-[#0A1A12] p-4 rounded-lg border border-emerald-100 dark:border-emerald-900/50 shadow-inner overflow-x-auto">
                                        {testResult}
                                    </pre>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>

        </div>
    );
}

function SettingsView({ showToast }) {
    const [apiKey, setApiKey] = useState('');
    const [showApiKey, setShowApiKey] = useState(false);
    const [baseUrl, setBaseUrl] = useState('');
    const [model, setModel] = useState('gpt-4o');
    const [systemPrompt, setSystemPrompt] = useState('你是一个专业的旅行规划助手。你可以调用外部工具来获取实时天气、景点信息和进行费用计算。请确保你的规划合理且符合用户预算。');
    const [maxRounds, setMaxRounds] = useState(5);

    const [testStatus, setTestStatus] = useState('idle'); // idle, testing, success, error

    // 模拟测试网络连接
    const handleTestConnection = () => {
        setTestStatus('testing');
        setTimeout(() => {
            // 简单模拟：如果有填写 API Key 则算成功，否则报错
            if (apiKey.length > 5) {
                setTestStatus('success');
                showToast('连接测试成功，API Key 有效', 'success');
            } else {
                setTestStatus('error');
                showToast('连接失败，请检查 API Key', 'error');
            }
            // 3秒后恢复默认状态
            setTimeout(() => setTestStatus('idle'), 3000);
        }, 1200);
    };

    const handleSave = () => {
        showToast('配置已保存', 'success');
    };

    const handleReset = () => {
        setApiKey('');
        setBaseUrl('');
        setModel('gpt-4o');
        setSystemPrompt('你是一个专业的旅行规划助手。你可以调用外部工具来获取实时天气、景点信息和进行费用计算。请确保你的规划合理且符合用户预算。');
        setMaxRounds(5);
        setTestStatus('idle');
        showToast('已恢复默认配置', 'success');
    };

    return (
        <div className="w-full max-w-[640px] mx-auto flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20 relative">

            <div className="mb-8">
                <h2 className="text-3xl font-bold mb-2 tracking-tight">⚙️ 系统设置</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">配置底层模型及 Agent 运行参数</p>
            </div>

            <div className="space-y-6">

                {/* ============ 分组 1：LLM 配置 ============ */}
                <div className="bg-white dark:bg-[#151E2E] p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all focus-within:border-[#7C6AF7]/50 focus-within:shadow-md">
                    <h3 className="text-sm font-bold mb-5 text-slate-800 dark:text-slate-200 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3">
                        <Brain size={16} className="text-[#7C6AF7]" /> LLM 配置
                    </h3>
                    <div className="space-y-5">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">API Key</label>
                            <div className="relative">
                                <input
                                    type={showApiKey ? "text" : "password"}
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder="sk-..."
                                    className="w-full py-2.5 pl-3 pr-10 text-sm bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-[#7C6AF7] focus:ring-1 focus:ring-[#7C6AF7] transition-all text-slate-800 dark:text-slate-200 placeholder-slate-400 font-mono"
                                />
                                <button
                                    onClick={() => setShowApiKey(!showApiKey)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors rounded-md hover:bg-slate-200 dark:hover:bg-slate-800"
                                >
                                    {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Base URL (可选)</label>
                            <input
                                type="text"
                                value={baseUrl}
                                onChange={(e) => setBaseUrl(e.target.value)}
                                placeholder="https://api.openai.com/v1"
                                className="w-full py-2.5 px-3 text-sm bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-[#7C6AF7] focus:ring-1 focus:ring-[#7C6AF7] transition-all text-slate-800 dark:text-slate-200 placeholder-slate-400 font-mono"
                            />
                        </div>

                        <div className="flex gap-4 items-end">
                            <div className="flex-1">
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">模型名称 (Model)</label>
                                {/* 巧妙使用 input + datalist，实现既能下拉选择，又能自由输入 */}
                                <input
                                    type="text"
                                    list="models-list"
                                    value={model}
                                    onChange={(e) => setModel(e.target.value)}
                                    placeholder="输入或选择模型..."
                                    className="w-full py-2.5 px-3 text-sm bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-[#7C6AF7] focus:ring-1 focus:ring-[#7C6AF7] transition-all text-slate-800 dark:text-slate-200 font-mono"
                                />
                                <datalist id="models-list">
                                    <option value="gpt-4o" />
                                    <option value="gpt-4o-mini" />
                                    <option value="deepseek-chat" />
                                    <option value="claude-3-5-sonnet" />
                                </datalist>
                            </div>

                            <button
                                onClick={handleTestConnection}
                                disabled={testStatus === 'testing'}
                                className={`h-[42px] px-5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all border
                  ${testStatus === 'testing' ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 cursor-wait' :
                                        testStatus === 'success' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30' :
                                            testStatus === 'error' ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/30' :
                                                'bg-white dark:bg-[#151E2E] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#7C6AF7] hover:text-[#7C6AF7] hover:bg-slate-50 dark:hover:bg-slate-800'
                                    }
                `}
                            >
                                {testStatus === 'testing' ? <Loader2 size={16} className="animate-spin" /> :
                                    testStatus === 'success' ? <CheckCircle2 size={16} /> :
                                        testStatus === 'error' ? <AlertTriangle size={16} /> :
                                            <Plug size={16} />}
                                {testStatus === 'testing' ? '处理中...' :
                                    testStatus === 'success' ? '连接成功' :
                                        testStatus === 'error' ? '连接失败' :
                                            '测试连接'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* ============ 分组 2：Agent 配置 ============ */}
                <div className="bg-white dark:bg-[#151E2E] p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all focus-within:border-[#7C6AF7]/50 focus-within:shadow-md">
                    <h3 className="text-sm font-bold mb-5 text-slate-800 dark:text-slate-200 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3">
                        <Activity size={16} className="text-[#7C6AF7]" /> Agent 配置
                    </h3>
                    <div className="space-y-5">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">System Prompt (系统提示词)</label>
                            <textarea
                                value={systemPrompt}
                                onChange={(e) => setSystemPrompt(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-3 text-sm outline-none focus:border-[#7C6AF7] focus:ring-1 focus:ring-[#7C6AF7] transition-all min-h-[120px] resize-y text-slate-800 dark:text-slate-200 leading-relaxed"
                            ></textarea>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">最大推理轮次 (Max Reasoning Rounds)</label>
                            <div className="flex items-center gap-3">
                                <input
                                    type="number"
                                    min="1" max="10"
                                    value={maxRounds}
                                    onChange={(e) => setMaxRounds(Number(e.target.value))}
                                    className="w-24 py-2 px-3 text-sm bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-[#7C6AF7] focus:ring-1 focus:ring-[#7C6AF7] transition-all text-slate-800 dark:text-slate-200 text-center font-mono"
                                />
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    限制 ReAct 循环的最大允许次数，防止死循环导致消耗大量 Token。
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ============ 分组 3：工具配置（MCP 扩展） ============ */}
                <div className="relative overflow-hidden group p-6 rounded-xl border-2 border-slate-200 border-dashed dark:border-slate-800 bg-slate-50/50 dark:bg-[#0F172A]/50">
                    {/* 遮罩层与敬请期待提示 */}
                    <div className="absolute inset-0 z-10 bg-slate-50/50 dark:bg-[#0F172A]/50 backdrop-blur-[1.5px] flex items-center justify-center">
                        <span className="bg-slate-800/90 dark:bg-slate-100/90 text-white dark:text-slate-900 text-xs px-4 py-2 rounded-full font-bold tracking-wide flex items-center gap-2 shadow-lg">
                            <Wrench size={14} /> 即将支持 MCP 工具接入
                        </span>
                    </div>
                    {/* 底层被模糊的内容 */}
                    <div className="opacity-30 pointer-events-none filter grayscale">
                        <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                            <Wrench size={16} /> 高级工具配置 (MCP Extensions)
                        </h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold mb-1.5">MCP Server URL</label>
                                <input type="text" disabled placeholder="http://localhost:3000/mcp" className="w-full py-2 px-3 text-sm bg-white border border-slate-200 rounded-lg" />
                            </div>
                            <div className="flex gap-2">
                                <button disabled className="px-4 py-1.5 bg-slate-200 text-slate-500 rounded text-xs font-medium">Sync Tools</button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ============ 底部按钮区域 ============ */}
                <div className="flex items-center justify-end gap-4 pt-6 mt-4 border-t border-slate-200 dark:border-slate-800">
                    <button
                        onClick={handleReset}
                        className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                        <RotateCcw size={16} /> 恢复默认
                    </button>
                    <button
                        onClick={handleSave}
                        className="flex items-center gap-2 px-8 py-2.5 bg-[#7C6AF7] hover:bg-[#6855eb] text-white text-sm font-bold rounded-lg transition-colors shadow-md shadow-purple-500/20"
                    >
                        <Save size={16} /> 保存配置
                    </button>
                </div>

            </div>
        </div>
    );
}

/* ================= 辅助组件 ================= */

// 左侧导航项组件 (实现左侧 3px 紫色竖条 + 15% 背景高亮)
function NavItem({ icon: Icon, label, isActive, onClick }) {
    return (
        <div className="px-3">
            <button
                onClick={onClick}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 relative
          ${isActive
                        ? 'text-[#7C6AF7] dark:text-[#9D8DF9] bg-[#7C6AF7]/15'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                    }
        `}
            >
                {/* 左侧 3px 紫色竖条 */}
                {isActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-2/3 bg-[#7C6AF7] rounded-r-full shadow-[0_0_8px_rgba(124,106,247,0.5)]"></div>
                )}
                <Icon size={18} />
                <span>{label}</span>
            </button>
        </div>
    );
}

// ReAct 时间线步骤组件
function TimelineStep({ icon, color, label, content, isLast = false }) {
    // 定义颜色映射字典
    const colorMap = {
        blue: {
            dot: 'bg-blue-500 shadow-blue-500/30',
            badgeBg: 'bg-blue-100 dark:bg-blue-500/20',
            badgeText: 'text-blue-700 dark:text-blue-400',
            badgeBorder: 'border-blue-200 dark:border-blue-500/30'
        },
        purple: {
            dot: 'bg-purple-500 shadow-purple-500/30',
            badgeBg: 'bg-purple-100 dark:bg-purple-500/20',
            badgeText: 'text-purple-700 dark:text-purple-400',
            badgeBorder: 'border-purple-200 dark:border-purple-500/30'
        },
        orange: {
            dot: 'bg-orange-500 shadow-orange-500/30',
            badgeBg: 'bg-orange-100 dark:bg-orange-500/20',
            badgeText: 'text-orange-700 dark:text-orange-400',
            badgeBorder: 'border-orange-200 dark:border-orange-500/30'
        },
        green: {
            dot: 'bg-emerald-500 shadow-emerald-500/30',
            badgeBg: 'bg-emerald-100 dark:bg-emerald-500/20',
            badgeText: 'text-emerald-700 dark:text-emerald-400',
            badgeBorder: 'border-emerald-200 dark:border-emerald-500/30'
        }
    };

    const theme = colorMap[color];

    return (
        <div className={`relative flex gap-4 ${isLast ? '' : 'pb-6'} z-10`}>
            {/* 轴心圆点 */}
            <div className="relative flex flex-col items-center mt-1">
                <div className={`w-3.5 h-3.5 rounded-full z-10 shadow-sm ${theme.dot} ring-4 ring-white dark:ring-[#151E2E]`}></div>
            </div>

            {/* 内容区 */}
            <div className="flex-1 -mt-1">
                {/* 徽章 */}
                <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold mb-2 border ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}>
                    {icon} {label}
                </div>
                {/* 实际内容 */}
                <div>
                    {content}
                </div>
            </div>
        </div>
    );
}

// Toast 通知组件 (右上角)
function Toast({ message, type, onClose }) {
    useEffect(() => {
        const timer = setTimeout(onClose, 3000);
        return () => clearTimeout(timer);
    }, [onClose]);

    const isSuccess = type === 'success';

    return (
        <div className={`fixed top-6 right-6 z-[100] flex items-center gap-2.5 px-4 py-3.5 rounded-xl shadow-xl font-medium text-sm animate-in slide-in-from-top-4 fade-in duration-300
      ${isSuccess
                ? 'bg-emerald-500 text-white shadow-emerald-500/20'
                : 'bg-red-500 text-white shadow-red-500/20'}
    `}>
            {isSuccess ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
            {message}
        </div>
    );
}

// 空状态组件 (居中显示)
function EmptyState({ icon: Icon, title, description, actionText, onAction }) {
    return (
        <div className="flex-1 flex flex-col items-center justify-center py-24 px-6 text-center animate-in fade-in duration-500">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-5 text-slate-400 dark:text-slate-500 shadow-sm">
                <Icon size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-2">{title}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-sm leading-relaxed">{description}</p>
            {actionText && onAction && (
                <button onClick={onAction} className="px-6 py-2.5 bg-[#7C6AF7] hover:bg-[#6855eb] text-white text-sm font-medium rounded-lg transition-colors shadow-sm">
                    {actionText}
                </button>
            )}
        </div>
    );
}

// 骨架屏组件 (内容加载占位)
function SkeletonPulse({ className }) {
    return <div className={`animate-pulse bg-slate-200 dark:bg-slate-700/50 rounded ${className}`}></div>;
}
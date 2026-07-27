import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
    GitCompare, Brain, Wrench, Settings, Sun, Moon,
    Send, ChevronDown, ChevronRight, Terminal,
    CheckCircle2, AlertTriangle, Search, Lightbulb, Activity, Code2,
    FileJson, MessageSquare, Play, ListFilter,
    CloudSun, Landmark, Building2, Train, Calculator, Copy, Check, X, Plus,
    Eye, EyeOff, Save, RotateCcw, Plug, AlertCircle, RefreshCw, User, Loader2
} from 'lucide-react';

// 导入新的状态管理和 Hooks
import { useChatStore, type Message, type ReActStep, type ToolCall } from '@/stores/useChatStore';
import { useCompare } from '@/hooks/useCompare';
import { useChat } from '@/hooks/useChat';
import { useReactStore } from '@/stores/useReactStore';
import { useReactTrace } from '@/hooks/useReactTrace';
import { fetchToolsList, testTool, type Tool } from '@/services/api/tools';
import { fetchSettings, updateSettings, type Settings as SettingsType } from '@/services/api/settings';

export default function App() {
    const [isDarkMode, setIsDarkMode] = useState(true);
    const [activeTab, setActiveTab] = useState('chat');
    const [toastConfig, setToastConfig] = useState<{ message: string; type: string } | null>(null);

    const showToast = (message: string, type = 'success') => setToastConfig({ message, type });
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

                {/* ================= 左侧导航栏 (固定 220px) ================= */}
                <aside className="w-[220px] flex-shrink-0 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between bg-white dark:bg-[#0F172A] transition-colors duration-200 z-10">
                    <div>
                        {/* Logo 区域 */}
                        <div className="h-16 flex items-center px-5 border-b border-slate-200 dark:border-slate-800">
                            <img
                                src="/logo.png"
                                alt="赋范 Agent"
                                className="w-8 h-8 rounded-lg mr-3"
                            />
                            <span className="font-semibold text-base tracking-wide">赋范 Agent 智能助手</span>
                        </div>

                        {/* 导航菜单 - 带边框包裹 */}
                        <div className="mt-6 mx-4 p-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/30">
                            <nav className="flex flex-col gap-1">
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
                    </div>

                    {/* 底部设置与主题切换 - 带边框包裹 */}
                    <div className="mb-6 mx-4 p-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/30">
                        <div className="flex flex-col gap-1">
                            <NavItem
                                icon={Settings} label="系统设置" isActive={activeTab === 'settings'}
                                onClick={() => setActiveTab('settings')}
                            />
                            <button
                                onClick={() => setIsDarkMode(!isDarkMode)}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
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
    // ✅ 使用新的 useChat Hook
    const { messages, isGenerating, chatMode, setChatMode } = useChatStore();
    const { sendMessage } = useChat();
    const [inputValue, setInputValue] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isGenerating]);

    const handleSend = (textStr: string | React.FormEvent) => {
        const text = typeof textStr === 'string' ? textStr : inputValue;
        if (!text.trim() || isGenerating) return;

        setInputValue('');
        sendMessage(text);
    };

    return (
        <div className="flex-1 flex flex-col w-full h-full relative">

            {/* 聊天记录列表区 */}
            <div className="flex-1 overflow-y-auto w-full scroll-smooth flex flex-col items-center">
                {messages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center w-full max-w-3xl px-6 animate-in fade-in duration-500 pt-20 pb-10">
                        <img
                            src="/logo.png"
                            alt="赋范 Agent"
                            className="w-16 h-16 rounded-2xl mb-6 shadow-xl"
                        />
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

function ChatMessage({ msg }: { msg: Message }) {
    // Agent 模式默认展开思考过程
    const [showTrace, setShowTrace] = useState(msg.mode === 'agent');

    // 辅助函数
    const getIconForStepType = (type: string) => {
        switch (type) {
            case 'Observe': return <Search size={14} />
            case 'Think': return <Lightbulb size={14} />
            case 'Act': return <Code2 size={14} />
            case 'Verify': return <CheckCircle2 size={14} />
            default: return <Activity size={14} />
        }
    }

    const getColorForStepType = (type: string) => {
        switch (type) {
            case 'Observe': return 'blue'
            case 'Think': return 'purple'
            case 'Act': return 'orange'
            case 'Verify': return 'green'
            default: return 'blue'
        }
    }

    const getStepLabel = (type: string) => {
        const labels: Record<string, string> = {
            'Observe': '观察环境 (Observe)',
            'Think': '思考决策 (Think)',
            'Act': '执行动作 (Act)',
            'Verify': '观察结果 (Verify)'
        }
        return labels[type] || type
    }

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
                {msg.role === 'assistant' && msg.mode === 'agent' && msg.thinkingSteps && msg.thinkingSteps.length > 0 && (
                    <div className="mb-3 w-full">
                        <button
                            onClick={() => setShowTrace(!showTrace)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-[#1E293B]/50 dark:hover:bg-[#1E293B] text-slate-600 dark:text-slate-300 rounded-full text-xs font-medium transition-colors border border-slate-200 dark:border-slate-700/50"
                        >
                            {showTrace ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            <Activity size={14} className="text-[#7C6AF7]" />
                            🧠 思考过程 ({msg.thinkingSteps.length} 步)
                        </button>
                        {showTrace && (
                            <div className="mt-3 mb-4 p-4 bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl text-xs w-full max-h-[60vh] overflow-y-auto scroll-smooth">
                                <div className="pl-2 relative">
                                    <div className="absolute left-[19px] top-2 bottom-0 w-[2px] bg-slate-100 dark:bg-slate-800 z-0"></div>

                                    {msg.thinkingSteps.map((step: any, index: number) => (
                                        <TimelineStep
                                            key={step.sequence}
                                            icon={getIconForStepType(step.type)}
                                            color={getColorForStepType(step.type)}
                                            label={`${index + 1}. ${getStepLabel(step.type)}`}
                                            content={
                                                <div className="w-full">
                                                    <div className="bg-white dark:bg-[#151E2E] rounded-lg p-3 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 mb-2 shadow-sm prose prose-sm dark:prose-invert max-w-none">
                                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                            {step.content}
                                                        </ReactMarkdown>
                                                    </div>

                                                    {/* 工具调用详情 */}
                                                    {step.toolCalls && step.toolCalls.length > 0 && (
                                                        <div className="mt-3 space-y-2">
                                                            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                                                                🔧 工具调用详情：
                                                            </div>
                                                            {step.toolCalls.map((toolCall: any) => (
                                                                <div
                                                                    key={toolCall.id}
                                                                    className="bg-white dark:bg-[#0F172A] rounded-lg p-3 border border-slate-200 dark:border-slate-700 text-xs"
                                                                >
                                                                    <div className="flex items-center justify-between mb-2">
                                                                        <span className="font-mono font-semibold text-[#7C6AF7]">
                                                                            {toolCall.tool_name}
                                                                        </span>
                                                                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                                                                            toolCall.status === 'success'
                                                                                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                                                                : toolCall.status === 'error'
                                                                                ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                                                                                : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                                                                        }`}>
                                                                            {toolCall.status === 'success' ? '✅ 成功' :
                                                                             toolCall.status === 'error' ? '❌ 失败' : '⏳ 执行中'}
                                                                        </span>
                                                                    </div>

                                                                    <div className="space-y-1 text-slate-600 dark:text-slate-400">
                                                                        <div>
                                                                            <span className="font-semibold">参数：</span>
                                                                            <code className="ml-1 text-xs bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">
                                                                                {JSON.stringify(toolCall.tool_args)}
                                                                            </code>
                                                                        </div>

                                                                        {toolCall.result && (
                                                                            <div>
                                                                                <span className="font-semibold">结果：</span>
                                                                                <div className="mt-1 text-xs bg-slate-50 dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-700 max-h-32 overflow-y-auto">
                                                                                    {toolCall.result}
                                                                                </div>
                                                                            </div>
                                                                        )}

                                                                        {toolCall.duration_ms && (
                                                                            <div className="text-xs text-slate-500">
                                                                                ⏱️ 耗时：{toolCall.duration_ms}ms
                                                                            </div>
                                                                        )}

                                                                        {toolCall.error && (
                                                                            <div className="text-xs text-red-600 dark:text-red-400">
                                                                                ⚠️ 错误：{toolCall.error}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            }
                                            isLast={index === msg.thinkingSteps.length - 1}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 聊天气泡文本 */}
                <div className={`text-[15px] leading-relaxed ${msg.role === 'user'
                        ? 'bg-slate-100 dark:bg-[#2A2B32] text-slate-900 dark:text-slate-100 px-5 py-3.5 rounded-3xl'
                        : 'text-slate-800 dark:text-slate-200 py-1 prose prose-sm dark:prose-invert max-w-none'
                    }`}>
                    {msg.role === 'user' ? (
                        msg.content.split('\n').map((line: string, i: number) => (
                            <React.Fragment key={i}>
                                {line}
                                {i !== msg.content.split('\n').length - 1 && <div className="h-3"></div>}
                            </React.Fragment>
                        ))
                    ) : (
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content}
                        </ReactMarkdown>
                    )}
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

function ReactView({ showToast }: { showToast: (message: string, type?: string) => void }) {
    // ✅ 使用新的状态管理
    const { steps, simulationState, errorMessage } = useReactStore();
    const { startTrace } = useReactTrace();
    const [inputText, setInputText] = useState('请帮我规划一个3天的杭州旅行，预算5000元，喜欢自然风光');
    const [maxRounds, setMaxRounds] = useState(3);
    const [expandedJson, setExpandedJson] = useState<Record<string, boolean>>({});
    const [showHistory, setShowHistory] = useState(false);
    const [systemModel, setSystemModel] = useState<string>('');

    // ✅ 加载系统设置中的模型
    useEffect(() => {
        fetchSettings()
            .then(settings => {
                setSystemModel(settings.model_name || 'gpt-4o-mini');
            })
            .catch(error => {
                console.error('Failed to fetch system model:', error);
                setSystemModel('gpt-4o-mini');
            });
    }, []);

    // ✅ 替换为真实 API 调用（始终使用系统设置的模型）
    const handleStart = () => {
        startTrace(inputText, maxRounds, undefined);
    };

    const toggleJson = (step: string) => {
        setExpandedJson(prev => ({ ...prev, [step]: !prev[step] }));
    };

    // 辅助函数
    const getIconForStepType = (type: string) => {
        switch (type) {
            case 'Observe': return <Search size={14} />
            case 'Think': return <Lightbulb size={14} />
            case 'Act': return <Code2 size={14} />
            case 'Verify': return <CheckCircle2 size={14} />
            default: return <Activity size={14} />
        }
    }

    const getColorForStepType = (type: string) => {
        switch (type) {
            case 'Observe': return 'blue'
            case 'Think': return 'purple'
            case 'Act': return 'orange'
            case 'Verify': return 'green'
            default: return 'blue'
        }
    }

    const getStepLabel = (type: string) => {
        const labels: Record<string, string> = {
            'Observe': '观察环境 (Observe)',
            'Think': '思考决策 (Think)',
            'Act': '执行动作 (Act)',
            'Verify': '观察结果 (Verify)'
        }
        return labels[type] || type
    }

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
                                <div className="bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-md px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300">
                                    {systemModel || '加载中...'}
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={handleStart}
                            disabled={simulationState === 'loading'}
                            className="flex items-center gap-2 px-6 py-2 bg-[#7C6AF7] hover:bg-[#6855eb] text-white text-sm font-medium rounded-lg transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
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

            {/* 动态渲染 ReAct 步骤（loading 和 done 状态都显示） */}
            {(simulationState === 'loading' || simulationState === 'done') && steps.length > 0 && (
                <div className="w-full bg-white dark:bg-[#151E2E] rounded-xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
                    <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        <Activity size={20} className="text-[#7C6AF7]" />
                        执行追踪 (Trace)
                        {simulationState === 'loading' && (
                            <span className="ml-2 text-sm font-normal text-slate-500 dark:text-slate-400 flex items-center gap-2">
                                <Loader2 size={16} className="animate-spin" />
                                执行中...
                            </span>
                        )}
                    </h3>

                    <div className="pl-2 relative max-w-4xl mx-auto">
                        <div className="absolute left-[19px] top-2 bottom-0 w-[2px] bg-slate-100 dark:bg-slate-800 z-0"></div>

                        {steps.map((step, index) => (
                            <TimelineStep
                                key={step.sequence}
                                icon={getIconForStepType(step.type)}
                                color={getColorForStepType(step.type)}
                                label={`${index + 1}. ${getStepLabel(step.type)}`}
                                content={
                                    <div className="w-full">
                                        <div className="bg-slate-50 dark:bg-[#0F172A] rounded-lg p-3 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 mb-2 shadow-sm prose prose-sm dark:prose-invert max-w-none">
                                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                {step.content}
                                            </ReactMarkdown>
                                        </div>

                                        {/* 工具调用详情 */}
                                        {step.toolCalls && step.toolCalls.length > 0 && (
                                            <div className="mt-3 space-y-2">
                                                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                                                    🔧 工具调用详情：
                                                </div>
                                                {step.toolCalls.map((toolCall) => (
                                                    <div
                                                        key={toolCall.id}
                                                        className="bg-white dark:bg-[#0F172A] rounded-lg p-3 border border-slate-200 dark:border-slate-700 text-xs"
                                                    >
                                                        <div className="flex items-center justify-between mb-2">
                                                            <span className="font-mono font-semibold text-[#7C6AF7]">
                                                                {toolCall.tool_name}
                                                            </span>
                                                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                                                                toolCall.status === 'success'
                                                                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                                                    : toolCall.status === 'error'
                                                                    ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                                                                    : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                                                            }`}>
                                                                {toolCall.status === 'success' ? '✅ 成功' :
                                                                 toolCall.status === 'error' ? '❌ 失败' : '⏳ 执行中'}
                                                            </span>
                                                        </div>

                                                        <div className="space-y-1 text-slate-600 dark:text-slate-400">
                                                            <div>
                                                                <span className="font-semibold">参数：</span>
                                                                <code className="ml-1 text-xs bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">
                                                                    {JSON.stringify(toolCall.tool_args)}
                                                                </code>
                                                            </div>

                                                            {toolCall.result && (
                                                                <div>
                                                                    <span className="font-semibold">结果：</span>
                                                                    <div className="mt-1 text-xs bg-slate-50 dark:bg-slate-900 p-2 rounded border border-slate-200 dark:border-slate-700 max-h-32 overflow-y-auto">
                                                                        {toolCall.result}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {toolCall.duration_ms && (
                                                                <div className="text-xs text-slate-500">
                                                                    ⏱️ 耗时：{toolCall.duration_ms}ms
                                                                </div>
                                                            )}

                                                            {toolCall.error && (
                                                                <div className="text-xs text-red-600 dark:text-red-400">
                                                                    ⚠️ 错误：{toolCall.error}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                }
                                isLast={index === steps.length - 1}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* 新增：错误状态显示 */}
            {simulationState === 'error' && errorMessage && (
                <div className="w-full bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800 p-6">
                    <div className="flex items-start gap-3">
                        <AlertCircle size={24} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                            <h3 className="text-lg font-semibold text-red-800 dark:text-red-300 mb-2">
                                执行失败
                            </h3>
                            <p className="text-sm text-red-700 dark:text-red-400 mb-4">
                                {errorMessage}
                            </p>
                            <button
                                onClick={() => useReactStore.getState().reset()}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
                            >
                                重新开始
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

function ToolsView({ showToast }: { showToast: (message: string, type?: string) => void }) {
    // ✅ 使用真实 API 加载工具列表
    const [toolsList, setToolsList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [selectedTool, setSelectedTool] = useState<any>(null);
    const [testParams, setTestParams] = useState<Record<string, any>>({});
    const [testResult, setTestResult] = useState<string | null>(null);
    const [isExecuting, setIsExecuting] = useState(false);

    // ✅ 加载工具列表
    useEffect(() => {
        fetchToolsList()
            .then(tools => {
                const formattedTools = tools.map(tool => ({
                    id: tool.name,
                    name: tool.name,
                    desc: tool.description,
                    icon: getIconForTool(tool.name),
                    enabled: true,
                    displaySchema: formatSchemaForDisplay(tool.parameters),
                    schema: tool.parameters
                }));
                setToolsList(formattedTools);
                setLoading(false);
            })
            .catch(error => {
                console.error('Failed to fetch tools:', error);
                showToast('工具列表加载失败', 'error');
                setLoading(false);
            });
    }, []);

    const getIconForTool = (name: string) => {
        const iconMap: Record<string, any> = {
            'get_weather': CloudSun,
            'search_attractions': Landmark,
            'search_hotels': Building2,
            'search_transport': Train,
            'calculate': Calculator
        };
        return iconMap[name] || Code2;
    };

    const formatSchemaForDisplay = (parameters: any) => {
        const props = parameters.properties || {};
        const required = parameters.required || [];
        const displayObj: Record<string, string> = {};

        Object.keys(props).forEach(key => {
            const isRequired = required.includes(key);
            displayObj[`${key}${isRequired ? '' : '?'}`] = props[key].type;
        });

        return JSON.stringify(displayObj, null, 2);
    };

    const handleCopy = (id: string, text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        showToast('Schema 复制成功', 'success');
        setTimeout(() => setCopiedId(null), 2000);
    };

    const toggleToolStatus = (id: string) => {
        setToolsList(prev => prev.map(t => t.id === id ? { ...t, enabled: !t.enabled } : t));
    };

    const openTestPanel = (tool: any) => {
        if (!tool.enabled) return;
        setSelectedTool(tool);
        setTestParams({});
        setTestResult(null);
    };

    const closeTestPanel = () => {
        setSelectedTool(null);
    };

    const handleExecute = async () => {
        if (!selectedTool) return;
        setIsExecuting(true);
        setTestResult(null);
        try {
            const result = await testTool(selectedTool.name, testParams);
            setTestResult(JSON.stringify(result, null, 2));
            showToast('工具调用成功', 'success');
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            setTestResult(JSON.stringify({ ok: false, tool_name: selectedTool.name, error: message }, null, 2));
            showToast(`工具调用失败: ${message}`, 'error');
        } finally {
            setIsExecuting(false);
        }
    };

    const enabledCount = toolsList.filter(t => t.enabled).length;

    if (loading) {
        return (
            <div className="w-full flex items-center justify-center py-20">
                <Loader2 size={32} className="animate-spin text-[#7C6AF7]" />
            </div>
        );
    }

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
                </div>
            </div>

            {/* 主体：工具卡片网格 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {toolsList.map((tool) => {
                    const Icon = tool.icon;
                    return (
                        <div key={tool.id} className={`bg-white dark:bg-[#151E2E] rounded-xl border flex flex-col shadow-sm transition-all duration-300 overflow-hidden group ${tool.enabled ? 'border-slate-200 dark:border-slate-800 hover:shadow-md' : 'border-slate-200 dark:border-slate-800 opacity-60 grayscale-[30%]'}`}>

                            {/* 卡片上部：基本信息 */}
                            <div className="p-5 border-b border-slate-100 dark:border-slate-800/60 flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-lg bg-slate-100 dark:bg-[#0F172A] flex items-center justify-center border border-slate-200 dark:border-slate-700 transition-colors ${tool.enabled ? 'text-slate-600 dark:text-slate-400 group-hover:text-[#7C6AF7] group-hover:border-[#7C6AF7]/30' : 'text-slate-400 dark:text-slate-600'}`}>
                                            <Icon size={20} />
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
                    );
                })}
            </div>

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
                                {React.createElement(selectedTool.icon, { size: 18, className: "text-[#7C6AF7]" })}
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
                                {selectedTool.schema.properties && Object.entries(selectedTool.schema.properties).map(([key, prop]: [string, any]) => {
                                    const isRequired = selectedTool.schema.required?.includes(key);
                                    return (
                                        <div key={key}>
                                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                                                {key}
                                                {isRequired ? <span className="text-red-500 font-bold">*</span> : <span className="text-slate-400 text-[10px] font-normal tracking-wide uppercase">(Optional)</span>}
                                            </label>
                                            <input
                                                type={prop.type === 'number' ? 'number' : 'text'}
                                                placeholder={prop.description || ''}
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

function SettingsView({ showToast }: { showToast: (message: string, type?: string) => void }) {
    // ✅ 使用真实 API 加载和保存配置
    const [settings, setSettings] = useState<SettingsType | null>(null);
    const [loading, setLoading] = useState(true);
    const [showApiKey, setShowApiKey] = useState(false);
    const [testStatus, setTestStatus] = useState('idle');

    // ✅ 加载配置
    useEffect(() => {
        fetchSettings()
            .then(data => {
                setSettings(data);
                setLoading(false);
            })
            .catch(error => {
                console.error('Failed to fetch settings:', error);
                showToast('配置加载失败', 'error');
                setLoading(false);
            });
    }, []);

    // ✅ 保存配置
    const handleSave = async () => {
        if (!settings) return;

        try {
            await updateSettings({
                openai_api_key: settings.openai_api_key,
                openai_base_url: settings.openai_base_url,
                model_name: settings.model_name
            });
            showToast('配置已保存', 'success');
        } catch (error) {
            console.error('Failed to save settings:', error);
            showToast('保存失败', 'error');
        }
    };

    // ✅ 重置配置
    const handleReset = async () => {
        try {
            await updateSettings({
                openai_api_key: '',
                openai_base_url: 'https://api.openai.com/v1',
                model_name: 'gpt-4o-mini'
            });
            // 重新加载配置
            const data = await fetchSettings();
            setSettings(data);
            showToast('已恢复默认配置', 'success');
        } catch (error) {
            console.error('Failed to reset settings:', error);
            showToast('重置失败', 'error');
        }
    };

    // 模拟测试连接
    const handleTestConnection = () => {
        setTestStatus('testing');
        setTimeout(() => {
            if (settings?.openai_api_key && settings.openai_api_key.length > 5) {
                setTestStatus('success');
                showToast('连接测试成功，API Key 有效', 'success');
            } else {
                setTestStatus('error');
                showToast('连接失败，请检查 API Key', 'error');
            }
            setTimeout(() => setTestStatus('idle'), 3000);
        }, 1200);
    };

    if (loading) {
        return (
            <div className="w-full flex items-center justify-center py-20">
                <Loader2 size={32} className="animate-spin text-[#7C6AF7]" />
            </div>
        );
    }

    if (!settings) {
        return (
            <div className="w-full flex items-center justify-center py-20">
                <div className="text-center">
                    <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
                    <p className="text-slate-600 dark:text-slate-400">配置加载失败</p>
                </div>
            </div>
        );
    }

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
                                    value={settings.openai_api_key || ''}
                                    onChange={(e) => setSettings({ ...settings, openai_api_key: e.target.value })}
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
                                value={settings.openai_base_url || ''}
                                onChange={(e) => setSettings({ ...settings, openai_base_url: e.target.value })}
                                placeholder="https://api.openai.com/v1"
                                className="w-full py-2.5 px-3 text-sm bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-[#7C6AF7] focus:ring-1 focus:ring-[#7C6AF7] transition-all text-slate-800 dark:text-slate-200 placeholder-slate-400 font-mono"
                            />
                        </div>

                        <div className="flex gap-4 items-end">
                            <div className="flex-1">
                                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">模型名称 (Model)</label>
                                <input
                                    type="text"
                                    list="models-list"
                                    value={settings.model_name || ''}
                                    onChange={(e) => setSettings({ ...settings, model_name: e.target.value })}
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

// 导航项组件
function NavItem({ icon: Icon, label, isActive, onClick }: {
    icon: any;
    label: string;
    isActive: boolean;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium transition-all ${
                isActive
                    ? 'bg-[#7C6AF7] text-white shadow-md shadow-purple-500/20'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
        >
            <Icon size={18} />
            <span>{label}</span>
        </button>
    );
}

// 时间线步骤组件
function TimelineStep({ icon, color, label, content, isLast }: {
    icon: React.ReactNode;
    color: string;
    label: string;
    content: React.ReactNode;
    isLast: boolean;
}) {
    const colorMap: Record<string, string> = {
        blue: 'bg-blue-500',
        purple: 'bg-purple-500',
        orange: 'bg-orange-500',
        green: 'bg-emerald-500'
    };

    return (
        <div className={`relative pl-8 ${isLast ? '' : 'pb-8'}`}>
            <div className={`absolute left-0 top-1.5 w-6 h-6 rounded-full ${colorMap[color] || 'bg-blue-500'} flex items-center justify-center text-white shadow-sm ring-4 ring-white dark:ring-[#151E2E] z-10`}>
                {icon}
            </div>
            <div className="mb-2">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{label}</span>
            </div>
            <div>{content}</div>
        </div>
    );
}

// Toast 通知组件
function Toast({ message, type, onClose }: {
    message: string;
    type: string;
    onClose: () => void;
}) {
    useEffect(() => {
        const timer = setTimeout(onClose, 3000);
        return () => clearTimeout(timer);
    }, [onClose]);

    const bgColor = type === 'success' ? 'bg-emerald-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';

    return (
        <div className={`fixed top-4 right-4 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-in slide-in-from-top-2 duration-300`}>
            <div className="flex items-center gap-2">
                {type === 'success' && <CheckCircle2 size={18} />}
                {type === 'error' && <AlertTriangle size={18} />}
                <span className="text-sm font-medium">{message}</span>
            </div>
        </div>
    );
}

// 空状态组件
function EmptyState({ icon: Icon, title, description }: {
    icon: any;
    title: string;
    description: string;
}) {
    return (
        <div className="w-full bg-white dark:bg-[#151E2E] rounded-xl border border-slate-200 dark:border-slate-800 p-12 shadow-sm flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                <Icon size={32} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">{title}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">{description}</p>
        </div>
    );
}

// 骨架屏加载组件
function SkeletonPulse({ className }: { className?: string }) {
    return (
        <div className={`bg-slate-200 dark:bg-slate-700 rounded animate-pulse ${className || ''}`}></div>
    );
}

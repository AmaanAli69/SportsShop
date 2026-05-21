import React, { useState, useEffect, useRef, useContext, useCallback } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Store } from '../Store';

// ─── Markdown-lite renderer (bold, bullets, newlines) ────────────────────────
function renderText(text) {
  return text
    .split('\n')
    .map((line, i) => {
      const parts = line.split(/\*\*(.*?)\*\*/g).map((chunk, j) =>
        j % 2 === 1 ? <strong key={j}>{chunk}</strong> : chunk
      );
      return (
        <span key={i}>
          {parts}
          <br />
        </span>
      );
    });
}

// ─── Product Card inside chat ────────────────────────────────────────────────
function ProductCard({ product, onAddToCart }) {
  const navigate = useNavigate();
  return (
    <div style={styles.productCard}>
      {product.image && (
        <img
          src={product.image}
          alt={product.name}
          style={styles.productImg}
          onError={e => { e.target.style.display = 'none'; }}
        />
      )}
      <div style={styles.productInfo}>
        <div style={styles.productName}>{product.name}</div>
        <div style={styles.productCat}>{product.category}</div>
        <div style={styles.productPrice}>PKR {product.price?.toLocaleString()}</div>
        <div style={styles.productActions}>
          <button style={styles.btnView} onClick={() => navigate(`/product/${product._id}`)}>View</button>
          <button style={styles.btnAdd} onClick={() => onAddToCart(product)}>+ Cart</button>
        </div>
      </div>
    </div>
  );
}

// ─── Draft flow steps ─────────────────────────────────────────────────────────
const DRAFT_STEPS = [
  { key: 'productIdea', prompt: '💡 **AI Product Draft**\n\nPlease enter the product title or short product idea.\n\n**Example:** Leather cricket ball, football shoes, gym gloves', placeholder: 'e.g. Leather cricket ball, football shoes, gym gloves' },
];

// ─── Quick-reply chips ────────────────────────────────────────────────────────
const QUICK_REPLIES = [
  '🔍 Show trending products',
  '📦 Track my order',
  '🛒 Help with cart',
  '↩️ Return policy',
  '🚚 Shipping info',
  '💳 Payment methods',
];

// ─── Main ChatBot Component ──────────────────────────────────────────────────
export default function ChatBot() {
  const { state, dispatch } = useContext(Store);
  const navigate = useNavigate();

  const [open,        setOpen]        = useState(false);
  const [messages,    setMessages]    = useState([
    {
      role: 'bot',
      text: `👋 Hi! I'm **SportsBot**, your AI shopping assistant.\n\nAsk me to find products, track orders, recommend gear, or answer any question!`,
      data: null,
    },
  ]);
  const [input,       setInput]       = useState('');
  const [loading,     setLoading]     = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [unread,      setUnread]      = useState(0);
  const [typing,      setTyping]      = useState(false);
  const abandonedRef = useRef(false);

  // ── Draft creation flow state ──────────────────────────────────────────────
  const [draftFlow, setDraftFlow] = useState({
    active: false,
    stepIndex: 0,   // 0-5
    data: {},
  });

  // Abandoned cart reminder
  useEffect(() => {
    const cartItems = state.cart?.cartItems || [];
    if (cartItems.length > 0 && !abandonedRef.current) {
      const timer = setTimeout(() => {
        abandonedRef.current = true;
        const names = cartItems.slice(0, 2).map(i => i.name).join(', ');
        appendBotMessage(
          `🛒 **Don't forget your cart!**\n\nYou have **${cartItems.length}** item(s) waiting: ${names}...\n\nComplete your purchase before they sell out! [Go to Cart →](/cart)`,
          null
        );
      }, 30000);
      return () => clearTimeout(timer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bottomRef  = useRef(null);
  const inputRef   = useRef(null);
  const suggestRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  useEffect(() => {
    if (open) setUnread(0);
  }, [open]);

  const fetchSuggestions = useCallback(async (q) => {
    if (q.length < 2) { setSuggestions([]); return; }
    try {
      const { data } = await axios.get(`/api/chat/suggestions?q=${encodeURIComponent(q)}`);
      setSuggestions(data);
    } catch {
      setSuggestions([]);
    }
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInput(val);
    if (!draftFlow.active) fetchSuggestions(val);
  };

  useEffect(() => {
    const handler = (e) => {
      if (suggestRef.current && !suggestRef.current.contains(e.target)) {
        setSuggestions([]);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleAddToCart = (product) => {
    dispatch({ type: 'CART_ADD_ITEM', payload: { ...product, qty: 1 } });
    appendBotMessage(`✅ **${product.name}** added to your cart! 🛒\n\nWant to checkout? Go to /cart`, null);
  };

  const appendBotMessage = (text, data) => {
    setMessages(prev => [...prev, { role: 'bot', text, data }]);
    if (!open) setUnread(n => n + 1);
  };

  // ── Draft flow handler ─────────────────────────────────────────────────────
  const handleDraftInput = async (rawInput) => {
    const trimmed = rawInput.trim();

    // Append user message
    setMessages(prev => [...prev, { role: 'user', text: trimmed, data: null }]);
    setInput('');

    // Only one step: productIdea → generate draft immediately
    setDraftFlow({ active: false, stepIndex: 0, data: {} });
    setLoading(true);
    setTyping(true);

    try {
      const { data: created } = await axios.post(
        '/api/product-drafts/generate',
        {
          productIdea: trimmed,
          source:      'chatbot',
        },
        { headers: { Authorization: `Bearer ${state.userInfo?.token}` } }
      );

      setTimeout(() => {
        setTyping(false);
        setLoading(false);
        appendBotMessage(
          `✅ **AI product draft created successfully.**\n\n` +
          `I generated the description, sports category, slug, and SEO meta fields.\n\n` +
          `📦 **Name:** ${created.name}\n` +
          `🆔 **Draft ID:** #${created._id.slice(-8).toUpperCase()}\n\n` +
          `Please review the draft and add price, stock, and image before publishing.`,
          { type: 'draftCreated', draftId: created._id }
        );
      }, 800);
    } catch (err) {
      setTyping(false);
      setLoading(false);
      const msg = err.response?.data?.message || 'Failed to create product draft. Please try again.';
      appendBotMessage(`⚠️ ${msg}`, null);
    }
  };

  // ── Start draft flow ───────────────────────────────────────────────────────
  const startDraftFlow = () => {
    const { userInfo } = state;
    if (!userInfo?.isAdmin) {
      appendBotMessage('🔒 Only admins can create product drafts.', null);
      return;
    }
    setDraftFlow({ active: true, stepIndex: 0, data: {} });
    appendBotMessage(
      `✨ **AI Product Draft Creator**\n\nType **cancel** at any time to stop.\n\n` +
      DRAFT_STEPS[0].prompt,
      null
    );
  };

  // ── Send message (normal or draft step) ───────────────────────────────────
  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg) return;

    // If the ✨ chip was clicked directly via sendMessage
    if (msg === '✨ Create AI Product Draft') {
      startDraftFlow();
      return;
    }

    // Handle cancel in draft flow
    if (draftFlow.active && msg.toLowerCase() === 'cancel') {
      setMessages(prev => [...prev, { role: 'user', text: msg, data: null }]);
      setInput('');
      setDraftFlow({ active: false, stepIndex: 0, data: {} });
      appendBotMessage('❌ Draft creation cancelled. How else can I help you?', null);
      return;
    }

    // Route to draft flow if active
    if (draftFlow.active) {
      handleDraftInput(msg);
      return;
    }

    // Normal chatbot flow
    setMessages(prev => [...prev, { role: 'user', text: msg, data: null }]);
    setInput('');
    setSuggestions([]);
    setLoading(true);
    setTyping(true);

    try {
      const { data } = await axios.post('/api/chat', {
        message: msg,
        userId: state.userInfo?._id || null,
      });
      setTimeout(() => {
        setTyping(false);
        appendBotMessage(data.reply, data.data);
        setLoading(false);
      }, 600);
    } catch (err) {
      setTyping(false);
      appendBotMessage('⚠️ Sorry, I encountered an error. Please try again.', null);
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setDraftFlow({ active: false, stepIndex: 0, data: {} });
    setMessages([{
      role: 'bot',
      text: `🔄 Chat cleared! How can I help you?\n\nAsk me about products, orders, recommendations, or any FAQ!`,
      data: null,
    }]);
  };

  // Current step placeholder (for draft flow)
  const currentStepPlaceholder = draftFlow.active
    ? DRAFT_STEPS[draftFlow.stepIndex]?.placeholder || 'Type your answer…'
    : 'Ask me anything…';

  return (
    <>
      {/* ── Floating Button ── */}
      <button
        style={{ ...styles.fab, ...(open ? styles.fabOpen : {}) }}
        onClick={() => setOpen(o => !o)}
        aria-label="Open chat"
        title="AI Shopping Assistant"
      >
        {open ? '✕' : '💬'}
        {!open && unread > 0 && (
          <span style={styles.badge}>{unread}</span>
        )}
      </button>

      {/* ── Chat Window ── */}
      {open && (
        <div style={styles.window}>
          {/* Header */}
          <div style={styles.header}>
            <div style={styles.headerLeft}>
              <div style={styles.avatar}>🤖</div>
              <div>
                <div style={styles.botName}>SportsBot</div>
                <div style={styles.botStatus}>
                  <span style={styles.statusDot}></span>
                  {draftFlow.active ? 'Creating AI Draft…' : 'Online'}
                </div>
              </div>
            </div>
            <div style={styles.headerActions}>
              <button style={styles.iconBtn} onClick={clearChat} title="Clear chat">🗑</button>
              <button style={styles.iconBtn} onClick={() => setOpen(false)} title="Close">✕</button>
            </div>
          </div>

          {/* Messages */}
          <div style={styles.messages}>
            {messages.map((msg, i) => (
              <div key={i}>
                <div style={{
                  ...styles.bubble,
                  ...(msg.role === 'user' ? styles.userBubble : styles.botBubble),
                }}>
                  {renderText(msg.text)}
                </div>

                {msg.data?.type === 'draftCreated' && (
                  <div style={styles.inlineActionWrap}>
                    <button
                      style={styles.inlineActionBtn}
                      onClick={() => { navigate('/admin/product-drafts'); setOpen(false); }}
                    >
                      Visit AI Drafts
                    </button>
                  </div>
                )}

                {/* Product Cards */}
                {msg.data?.type === 'products' && msg.data.products?.length > 0 && (
                  <div style={styles.productList}>
                    {msg.data.products.map(p => (
                      <ProductCard key={p._id} product={p} onAddToCart={handleAddToCart} />
                    ))}
                  </div>
                )}

                {/* Order Timeline */}
                {msg.data?.type === 'orders' && msg.data.orders?.length > 0 && (
                  <div style={styles.orderList}>
                    {msg.data.orders.map(o => (
                      <div key={o._id} style={styles.orderCard}>
                        <div style={styles.orderHeader}>
                          <strong>#{o._id.toString().slice(-6).toUpperCase()}</strong>
                          <span style={{
                            ...styles.orderBadge,
                            background: o.isDelivered ? '#10b981' : o.isPaid ? '#3b82f6' : '#f59e0b',
                          }}>
                            {o.isDelivered ? '✅ Delivered' : o.isPaid ? '🚚 Shipped' : '⏳ Processing'}
                          </span>
                        </div>
                        <div style={styles.orderTimeline}>
                          <TimelineStep done={true}  label="Order Placed"        date={new Date(o.createdAt).toLocaleDateString()} />
                          <TimelineStep done={o.isPaid} label="Payment Confirmed" date={o.paidAt ? new Date(o.paidAt).toLocaleDateString() : '—'} />
                          <TimelineStep done={o.isPaid} label="Shipped"           date={o.isPaid ? 'In Transit' : '—'} />
                          <TimelineStep done={o.isDelivered} label="Delivered"    date={o.deliveredAt ? new Date(o.deliveredAt).toLocaleDateString() : '—'} />
                        </div>
                        <button
                          style={styles.orderViewBtn}
                          onClick={() => { navigate(`/order/${o._id}`); setOpen(false); }}
                        >
                          View Full Order →
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* Typing indicator */}
            {typing && (
              <div style={{ ...styles.bubble, ...styles.botBubble, ...styles.typing }}>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Replies — hidden during draft flow */}
          {!draftFlow.active && (
            <div style={styles.quickReplies}>
              {QUICK_REPLIES.map(r => (
                <button key={r} style={styles.quickBtn} onClick={() => sendMessage(r)}>
                  {r}
                </button>
              ))}
              {/* Admin-only draft chip */}
              {state.userInfo?.isAdmin && (
                <button
                  style={styles.quickBtn}
                  onClick={startDraftFlow}
                  title="Create an AI-generated product draft"
                >
                  ✨ Create AI Product Draft
                </button>
              )}
            </div>
          )}

          {/* Draft progress bar */}
          {draftFlow.active && (
            <div style={styles.draftProgress}>
              <div style={{ fontSize: '11px', color: '#6366f1', fontWeight: 600, marginBottom: 4 }}>
                ✨ AI Draft Creator — Enter product idea
              </div>
              <div style={styles.progressTrack}>
                <div style={{
                  ...styles.progressFill,
                  width: '50%',
                }} />
              </div>
              <div style={{ fontSize: '10px', color: '#9ca3af', marginTop: 2 }}>
                Type <strong>cancel</strong> to stop
              </div>
            </div>
          )}

          {/* Input + Suggestions */}
          <div style={styles.inputArea} ref={suggestRef}>
            {suggestions.length > 0 && !draftFlow.active && (
              <div style={styles.suggestions}>
                {suggestions.map((s, i) => (
                  <div
                    key={i}
                    style={styles.suggestion}
                    onMouseDown={() => {
                      setInput(s.text);
                      setSuggestions([]);
                      inputRef.current?.focus();
                    }}
                  >
                    🔍 {s.text}
                  </div>
                ))}
              </div>
            )}
            <div style={styles.inputRow}>
              <input
                ref={inputRef}
                style={styles.input}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder={currentStepPlaceholder}
                disabled={loading}
              />
              <button
                style={{ ...styles.sendBtn, opacity: loading ? 0.5 : 1 }}
                onClick={() => sendMessage()}
                disabled={loading || !input.trim()}
              >
                ➤
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
        .typing-dot { display:inline-block; width:7px; height:7px; border-radius:50%; background:#6366f1; margin:0 2px; animation: bounce 1.2s infinite; }
        .typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .typing-dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes slideUp {
          from { opacity:0; transform:translateY(20px); }
          to   { opacity:1; transform:translateY(0); }
        }
        @keyframes pulse {
          0%,100% { box-shadow: 0 0 0 0 rgba(99,102,241,0.4); }
          50%      { box-shadow: 0 0 0 12px rgba(99,102,241,0); }
        }
      `}</style>
    </>
  );
}

// ─── Timeline Step Component ─────────────────────────────────────────────────
function TimelineStep({ done, label, date }) {
  return (
    <div style={styles.timelineStep}>
      <div style={{ ...styles.timelineDot, background: done ? '#10b981' : '#d1d5db' }}></div>
      <div>
        <div style={{ fontSize: '12px', fontWeight: done ? '600' : '400', color: done ? '#111' : '#9ca3af' }}>{label}</div>
        <div style={{ fontSize: '11px', color: '#6b7280' }}>{date}</div>
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = {
  fab: {
    position: 'fixed',
    bottom: '28px',
    right: '28px',
    width: '58px',
    height: '58px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    color: '#fff',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    zIndex: 9999,
    boxShadow: '0 4px 20px rgba(99,102,241,0.5)',
    animation: 'pulse 2.5s infinite',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'transform 0.2s',
  },
  fabOpen: {
    animation: 'none',
    background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
  },
  badge: {
    position: 'absolute',
    top: '-4px',
    right: '-4px',
    background: '#ef4444',
    color: '#fff',
    borderRadius: '50%',
    width: '20px',
    height: '20px',
    fontSize: '11px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    border: '2px solid #fff',
  },
  window: {
    position: 'fixed',
    bottom: '100px',
    right: '28px',
    width: '370px',
    maxHeight: '620px',
    background: '#fff',
    borderRadius: '20px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 9998,
    overflow: 'hidden',
    animation: 'slideUp 0.3s ease',
    fontFamily: "'Segoe UI', system-ui, sans-serif",
  },
  header: {
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    color: '#fff',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '10px' },
  avatar: {
    width: '38px',
    height: '38px',
    background: 'rgba(255,255,255,0.2)',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '20px',
  },
  botName: { fontSize: '15px', fontWeight: '700' },
  botStatus: { fontSize: '11px', opacity: 0.85, display: 'flex', alignItems: 'center', gap: '4px' },
  statusDot: { width: '7px', height: '7px', background: '#86efac', borderRadius: '50%', display: 'inline-block' },
  headerActions: { display: 'flex', gap: '6px' },
  iconBtn: {
    background: 'rgba(255,255,255,0.2)',
    border: 'none',
    color: '#fff',
    borderRadius: '8px',
    width: '28px',
    height: '28px',
    cursor: 'pointer',
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    background: '#f8f9ff',
  },
  bubble: {
    maxWidth: '88%',
    padding: '10px 14px',
    borderRadius: '16px',
    fontSize: '13.5px',
    lineHeight: '1.5',
    wordBreak: 'break-word',
  },
  botBubble: {
    background: '#fff',
    color: '#1e293b',
    borderBottomLeftRadius: '4px',
    alignSelf: 'flex-start',
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
  },
  userBubble: {
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    color: '#fff',
    borderBottomRightRadius: '4px',
    alignSelf: 'flex-end',
  },
  typing: {
    display: 'flex',
    gap: '4px',
    alignItems: 'center',
    padding: '12px 16px',
  },
  productList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginTop: '6px',
  },
  productCard: {
    background: '#fff',
    borderRadius: '12px',
    padding: '10px',
    display: 'flex',
    gap: '10px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    border: '1px solid #e5e7eb',
  },
  productImg: { width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 },
  productInfo: { flex: 1, minWidth: 0 },
  productName: { fontSize: '13px', fontWeight: '600', color: '#1e293b', marginBottom: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  productCat: { fontSize: '11px', color: '#6366f1', marginBottom: '2px' },
  productPrice: { fontSize: '13px', fontWeight: '700', color: '#10b981', marginBottom: '6px' },
  productActions: { display: 'flex', gap: '6px' },
  btnView: { flex: 1, padding: '4px 8px', background: '#f1f5f9', color: '#4b5563', border: 'none', borderRadius: '6px', fontSize: '11px', cursor: 'pointer', fontWeight: '600' },
  btnAdd: { flex: 1, padding: '4px 8px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '11px', cursor: 'pointer', fontWeight: '600' },
  orderList: { display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' },
  orderCard: { background: '#fff', borderRadius: '12px', padding: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', border: '1px solid #e5e7eb' },
  orderHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' },
  orderBadge: { color: '#fff', padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '600' },
  orderTimeline: { display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' },
  timelineStep: { display: 'flex', alignItems: 'flex-start', gap: '8px' },
  timelineDot: { width: '10px', height: '10px', borderRadius: '50%', marginTop: '3px', flexShrink: 0 },
  orderViewBtn: { width: '100%', padding: '7px', background: '#f1f5f9', border: 'none', borderRadius: '8px', fontSize: '12px', cursor: 'pointer', color: '#6366f1', fontWeight: '600' },
  quickReplies: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    padding: '8px 12px',
    background: '#fff',
    borderTop: '1px solid #f1f5f9',
  },
  quickBtn: {
    padding: '5px 10px',
    background: '#f1f5f9',
    border: '1px solid #e5e7eb',
    borderRadius: '20px',
    fontSize: '11px',
    cursor: 'pointer',
    color: '#4b5563',
    whiteSpace: 'nowrap',
    transition: 'all 0.15s',
  },
  inlineActionWrap: {
    marginTop: '6px',
    display: 'flex',
    justifyContent: 'flex-start',
  },
  inlineActionBtn: {
    padding: '7px 12px',
    background: '#f1f5f9',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    fontSize: '12px',
    cursor: 'pointer',
    color: '#4b5563',
    fontWeight: '600',
  },
  draftProgress: {
    padding: '8px 12px',
    background: '#f8f9ff',
    borderTop: '1px solid #e5e7eb',
  },
  progressTrack: {
    height: '4px',
    background: '#e5e7eb',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    borderRadius: '4px',
    transition: 'width 0.3s ease',
  },
  inputArea: { padding: '10px 12px', background: '#fff', borderTop: '1px solid #f1f5f9', position: 'relative' },
  suggestions: {
    position: 'absolute',
    bottom: '100%',
    left: '12px',
    right: '12px',
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    overflow: 'hidden',
    zIndex: 10,
  },
  suggestion: {
    padding: '9px 14px',
    fontSize: '12.5px',
    cursor: 'pointer',
    color: '#374151',
    borderBottom: '1px solid #f3f4f6',
    transition: 'background 0.1s',
  },
  inputRow: { display: 'flex', gap: '8px', alignItems: 'center' },
  input: {
    flex: 1,
    padding: '10px 14px',
    border: '1.5px solid #e5e7eb',
    borderRadius: '12px',
    fontSize: '13.5px',
    outline: 'none',
    color: '#1e293b',
    background: '#f8f9ff',
    transition: 'border-color 0.2s',
  },
  sendBtn: {
    width: '40px',
    height: '40px',
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    color: '#fff',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontSize: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
};

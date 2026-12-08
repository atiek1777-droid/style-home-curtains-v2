import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronDown, Clock3, ExternalLink,
  ImagePlus, LayoutDashboard, LogIn, LogOut, Menu, MessageCircle, Package,
  Pencil, Phone, Plus, Ruler, Search, Send, ShieldCheck, SlidersHorizontal,
  Sparkles, Trash2, Upload, X, Zap, Sofa, MapPin, ClipboardList, Eye, EyeOff,
} from 'lucide-react';
import { supabase, isCloudConfigured, friendlyError } from './supabase';
import { seedProducts, categories, requestStatuses, PHONE_PRIMARY, PHONE_SECONDARY, WHATSAPP_NUMBER, BRAND_NAME, BRAND_AR, TAGLINE } from './data';
import './style.css';

const imageUrl = (p) => p?.image_url || p?.imageUrl || '/images/curtain-modern-grey.webp';
const productFromDb = (p) => ({ id: p.id, name: p.name, category: p.category, description: p.description || '', imageUrl: p.image_url, badge: p.badge || '', featured: Boolean(p.is_featured), active: p.is_active !== false, sortOrder: p.sort_order || 999 });
const whatsapp = (text = '') => `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
const call = (number) => { window.location.href = `tel:${number}`; };
const localOrdersKey = 'style-home-local-orders-v2';
const localOrders = () => { try { return JSON.parse(localStorage.getItem(localOrdersKey) || '[]'); } catch { return []; } };
const dateLabel = (v) => { try { return new Date(v).toLocaleString('ar-SA'); } catch { return String(v || ''); } };
const normalizePhone = (v) => String(v || '').trim().replace(/[\s()-]/g, '');

function App() {
  const [page, setPage] = useState('home');
  const [category, setCategory] = useState('الكل');
  const [selected, setSelected] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState(seedProducts);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [adminUser, setAdminUser] = useState(null);
  const [adminReady, setAdminReady] = useState(false);
  const [orders, setOrders] = useState([]);
  const [adminTab, setAdminTab] = useState('orders');
  const [notice, setNotice] = useState('');
  const [lastOrder, setLastOrder] = useState(null);

  const go = useCallback((next) => {
    setPage(next); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadProducts = useCallback(async () => {
    if (!supabase) { setProducts(seedProducts); return; }
    setCatalogLoading(true); setCatalogError('');
    const { data, error } = await supabase.from('products').select('*').eq('is_active', true).order('sort_order', { ascending: true });
    if (error) { setCatalogError(friendlyError(error)); setProducts(seedProducts); }
    else if (data?.length) setProducts(data.map(productFromDb));
    else setProducts(seedProducts);
    setCatalogLoading(false);
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!supabase || !adminUser) return;
    const [pRes, oRes] = await Promise.all([
      supabase.from('products').select('*').order('sort_order', { ascending: true }),
      supabase.from('quote_requests').select('*').order('created_at', { ascending: false }),
    ]);
    if (!pRes.error) setProducts((pRes.data || []).map(productFromDb));
    if (!oRes.error) setOrders(oRes.data || []);
    if (pRes.error || oRes.error) setNotice(friendlyError(pRes.error || oRes.error));
  }, [adminUser]);

  useEffect(() => { loadProducts(); }, [loadProducts]);
  useEffect(() => {
    if (!supabase) { setAdminReady(true); return; }
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive || !data.session?.user) { if (alive) setAdminReady(true); return; }
      const { data: row } = await supabase.from('admin_users').select('user_id,display_name').eq('user_id', data.session.user.id).maybeSingle();
      if (alive && row) { setAdminUser({ ...data.session.user, displayName: row.display_name }); }
      if (alive) setAdminReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) { setAdminUser(null); setOrders([]); }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);
  useEffect(() => { if (adminUser) loadAdminData(); }, [adminUser, loadAdminData]);

  const shown = useMemo(() => products.filter(p => p.active !== false && (category === 'الكل' || p.category === category) && `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(query.toLowerCase())), [products, category, query]);
  const featured = useMemo(() => products.filter(p => p.active !== false && p.featured).slice(0, 4), [products]);

  const openQuote = (product) => { setSelected(product || null); go('quote'); };
  const showDetail = (product) => { setSelected(product); go('detail'); };
  const openAdmin = () => { if (!isCloudConfigured) { setNotice('لوحة الإدارة تحتاج إعداد Supabase أولاً. اتبع دليل التشغيل داخل الحزمة.'); go('admin-login'); return; } go('admin-login'); };

  return <div className="app-shell" dir="rtl">
    <header className="topbar">
      <button className="mobile-menu-btn" aria-label="القائمة" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button>
      <button className="brand" onClick={() => go('home')} aria-label="الرئيسية">
        <img src="/images/style-home-logo.png" alt="شعار ستايل هوم"/>
        <span><b>STYLE HOME</b><small>CURTAINS & FURNITURE</small></span>
      </button>
      <nav className="desktop-nav">
        <button className={page === 'home' ? 'nav-active' : ''} onClick={() => go('home')}>الرئيسية</button>
        <button className={page === 'catalog' ? 'nav-active' : ''} onClick={() => { setCategory('الكل'); go('catalog'); }}>معرض الستائر</button>
        <button onClick={() => go('about')}>من نحن</button>
        <button onClick={() => go('contact')}>تواصل معنا</button>
      </nav>
      <button className="top-quote" onClick={() => openQuote(null)}>اطلب تسعيرك <ArrowLeft size={17}/></button>
    </header>
    {menuOpen && <div className="mobile-menu"><button onClick={() => go('home')}>الرئيسية</button><button onClick={() => { setCategory('الكل'); go('catalog'); }}>معرض الستائر</button><button onClick={() => go('about')}>من نحن</button><button onClick={() => go('contact')}>تواصل معنا</button><button onClick={openAdmin}>دخول الإدارة</button></div>}

    <main>
      {page === 'home' && <HomePage go={go} openQuote={openQuote} showDetail={showDetail} featured={featured} products={products} setCategory={setCategory}/>}
      {page === 'catalog' && <CatalogPage products={products} shown={shown} category={category} setCategory={setCategory} query={query} setQuery={setQuery} showDetail={showDetail} openQuote={openQuote} loading={catalogLoading} error={catalogError}/>}
      {page === 'detail' && selected && <ProductDetail product={selected} onBack={() => go('catalog')} onQuote={() => openQuote(selected)}/>}
      {page === 'quote' && <QuotePage selected={selected} onBack={() => go(selected ? 'detail' : 'catalog')} onSuccess={(order, remote) => { setLastOrder({ ...order, remote }); go('sent'); }}/>}
      {page === 'sent' && <SuccessPage order={lastOrder} go={go}/>}
      {page === 'about' && <AboutPage go={go}/>}
      {page === 'contact' && <ContactPage openQuote={openQuote}/>}
      {page === 'admin-login' && <AdminLogin ready={adminReady} notice={notice} onLogin={async (email, password) => {
        if (!supabase) throw new Error('إعداد Supabase غير مكتمل. راجع ملف دليل النشر.');
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const { data: row, error: roleError } = await supabase.from('admin_users').select('user_id,display_name').eq('user_id', data.user.id).maybeSingle();
        if (roleError || !row) { await supabase.auth.signOut(); throw new Error('هذا الحساب ليس لديه صلاحية إدارة. أضف UID إلى جدول admin_users كما هو موضح في دليل الإعداد.'); }
        setAdminUser({ ...data.user, displayName: row.display_name }); go('admin');
      }}/>}
      {page === 'admin' && <AdminDashboard user={adminUser} products={products} orders={orders} notice={notice} tab={adminTab} setTab={setAdminTab} refresh={loadAdminData} onLogout={async () => { await supabase?.auth.signOut(); setAdminUser(null); go('home'); }} onNotice={setNotice}/>}
      {page === 'privacy' && <PrivacyPage/>}
    </main>

    <footer className="footer">
      <div className="footer-main"><div className="footer-brand"><img src="/images/style-home-logo.png" alt="STYLE HOME"/><div><b>{BRAND_NAME}</b><span>{TAGLINE}</span></div></div><p>تفصيل وتركيب الستائر المودرن والكلاسيكية والذكية، والكنب والمفروشات.</p></div>
      <div className="footer-actions"><button onClick={() => call(PHONE_PRIMARY)}><Phone size={16}/>{PHONE_PRIMARY}</button><button onClick={() => call(PHONE_SECONDARY)}><Phone size={16}/>{PHONE_SECONDARY}</button><a href={whatsapp()} target="_blank" rel="noreferrer"><MessageCircle size={16}/> واتساب</a></div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} STYLE HOME CURTAINS</span><div><button onClick={() => go('privacy')}>الخصوصية</button><button onClick={openAdmin}>دخول الإدارة</button></div></div>
    </footer>
    <a className="floating-whatsapp" href={whatsapp()} target="_blank" rel="noreferrer" aria-label="تواصل عبر واتساب"><MessageCircle/><span>واتساب</span></a>
  </div>;
}

function HomePage({ go, openQuote, showDetail, featured, products, setCategory }) {
  const categoriesHome = [
    { title: 'ستائر مودرن', category: 'مودرن', image: '/images/curtain-modern-grey.webp' },
    { title: 'ستائر كلاسيك', category: 'كلاسيك', image: '/images/curtain-classic-beige.webp' },
    { title: 'بلاك أوت', category: 'بلاك أوت', image: '/images/curtain-blackout.webp' },
    { title: 'ستائر شفافة', category: 'شفافة', image: '/images/curtain-sheer.webp' },
  ];
  return <>
    <section className="hero-section">
      <div className="hero-copy"><span className="eyebrow"><Sparkles size={15}/> {TAGLINE}</span><h1>ستائر تكمّل جمال <em>مساحتك.</em></h1><p>نصمم ونفصّل ونركّب الستائر التي تشبه ذوقك؛ من المودرن إلى الكلاسيك، ومن الستائر الذكية إلى حلول التعتيم والشفافية.</p><div className="hero-buttons"><button className="btn-primary" onClick={() => go('catalog')}>اكتشف معرض الستائر <ArrowLeft size={17}/></button><button className="btn-outline" onClick={() => openQuote(null)}>اطلب تسعيرة الآن</button></div><div className="hero-highlights"><span><CheckCircle2/> تفصيل حسب المقاس</span><span><CheckCircle2/> تركيب احترافي</span><span><CheckCircle2/> حلول ذكية</span></div></div>
      <div className="hero-visual"><img src="/images/curtain-living-room.webp" alt="ستائر ستايل هوم في غرفة معيشة"/><div className="hero-image-caption"><b>تفاصيل تصنع الفرق</b><span>من اختيار القماش حتى التركيب</span></div><div className="hero-stamp"><span>STYLE HOME</span><b>أناقة تدوم</b></div></div>
    </section>
    <section className="benefit-strip"><div><b>01</b><span>اختيارات متنوعة</span></div><div><b>02</b><span>تفصيل حسب الطلب</span></div><div><b>03</b><span>خيارات تحكم ذكية</span></div><div><b>04</b><span>اهتمام بالتفاصيل</span></div></section>
    <section className="content-section"><SectionHeading eyebrow="اكتشف خياراتنا" title="كل نافذة لها" emphasis="ستايلها" sub="اختر النوع الأقرب لذوقك، ودع الباقي علينا." action="عرض جميع الأنواع" onAction={() => go('catalog')}/><div className="category-cards">{categoriesHome.map(c => <button className="category-card" key={c.category} onClick={() => { setCategory(c.category); go('catalog'); }}><img src={c.image} alt={c.title}/><span>{c.title}<ArrowLeft size={17}/></span></button>)}</div></section>
    <section className="smart-promo"><div className="smart-icon"><Zap size={28}/></div><div><span className="eyebrow">تقنية وراحة</span><h2>تحكم بستائرك <em>بلمسة واحدة</em></h2><p>ستائر كهربائية ذكية مع خيارات التحكم بالريموت أو الجوال والواي فاي.</p></div><button className="btn-light" onClick={() => openQuote(products.find(p => p.id === 'seed-smart' || p.name.includes('ذكية')))}>اطلب الستائر الذكية <ArrowLeft size={17}/></button></section>
    <section className="content-section"><SectionHeading eyebrow="مختارات ستايل هوم" title="تصاميم تلهم" emphasis="اختيارك" sub="نماذج من أنواع الستائر والخامات المتاحة للتفصيل حسب الطلب." action="المعرض الكامل" onAction={() => go('catalog')}/><div className="products-grid">{(featured.length ? featured : products.slice(0, 4)).map(p => <ProductCard key={p.id} product={p} onOpen={() => showDetail(p)} onQuote={() => openQuote(p)}/>)}</div></section>
    <section className="closing-banner"><span className="eyebrow">{BRAND_NAME}</span><h2>بيتك يستحق لمسة <em>أجمل</em></h2><p>أرسل تفاصيل نافذتك، وسنساعدك في اختيار التصميم والخامة المناسبة.</p><button className="btn-primary" onClick={() => openQuote(null)}>ابدأ طلب التسعير <ArrowLeft size={17}/></button></section>
  </>;
}

function SectionHeading({ eyebrow, title, emphasis, sub, action, onAction }) { return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title} <em>{emphasis}</em></h2><p>{sub}</p></div>{action && <button className="text-action" onClick={onAction}>{action}<ArrowLeft size={16}/></button>}</div>; }
function ProductCard({ product, onOpen, onQuote }) { return <article className="product-card"><button className="product-image" onClick={onOpen}><img src={imageUrl(product)} alt={product.name}/>{product.badge && <span className="product-badge">{product.badge}</span>}</button><div className="product-card-body"><small>{product.category}</small><h3>{product.name}</h3><p>{product.description}</p><div className="product-card-actions"><button onClick={onOpen}>التفاصيل <ArrowLeft size={15}/></button><button className="mini-action" onClick={onQuote}>اطلب تسعير</button></div></div></article>; }

function CatalogPage({ products, shown, category, setCategory, query, setQuery, showDetail, openQuote, loading, error }) {
  useEffect(() => { const handler = (e) => setCategory(e.detail); window.addEventListener('stylehome-category', handler); return () => window.removeEventListener('stylehome-category', handler); }, [setCategory]);
  return <section className="page-section"><div className="page-title"><span className="eyebrow">معرض ستايل هوم</span><h1>اكتشف عالم <em>الستائر</em></h1><p>تصفح الأنواع والتصاميم، ثم اختر ما يناسب منزلك وأرسل طلب التسعير.</p></div><div className="catalog-tools"><label className="search-field"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحث عن نوع الستارة أو الخامة..."/></label><div className="filter-chips">{categories.map(c => <button key={c} className={category === c ? 'selected' : ''} onClick={() => setCategory(c)}>{c}</button>)}</div></div>{loading && <p className="state-note">جارٍ تحميل المعرض…</p>}{error && <p className="state-note warning">تعذر تحميل نسخة المعرض السحابية؛ يتم عرض الصور المرفقة مع التطبيق. {error}</p>}<div className="products-grid">{shown.map(p => <ProductCard key={p.id} product={p} onOpen={() => showDetail(p)} onQuote={() => openQuote(p)}/>)}</div>{shown.length === 0 && <p className="empty-state">لا توجد منتجات في هذا التصنيف حالياً.</p>}</section>;
}

function ProductDetail({ product, onBack, onQuote }) { return <section className="detail-section"><button className="back-link" onClick={onBack}><ArrowRight size={17}/> العودة للمعرض</button><div className="detail-grid"><img className="detail-photo" src={imageUrl(product)} alt={product.name}/><div className="detail-copy"><span className="eyebrow">{product.category}</span><h1>{product.name}</h1><p>{product.description}</p><ul><li><CheckCircle2/> تفصيل حسب المقاس المطلوب</li><li><CheckCircle2/> خيارات متعددة للأقمشة والألوان</li><li><CheckCircle2/> إمكانية طلب المعاينة والتركيب</li></ul><button className="btn-primary" onClick={onQuote}>اطلب تسعير هذا التصميم <ArrowLeft size={17}/></button><small>السعر النهائي يحدد بعد مراجعة المقاسات والخامة والملحقات والتركيب.</small></div></div></section>; }

function QuotePage({ selected, onBack, onSuccess }) {
  const [form, setForm] = useState({ name: '', phone: '', city: '', district: '', room: 'غرفة نوم', curtainType: selected?.name || 'ستائر مخصصة', width: '', height: '', quantity: '1', fabric: '', install: 'تفصيل وتركيب', notes: '' });
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = (key, value) => setForm(prev => ({ ...prev, [key]: value }));
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      let attachmentPath = null;
      if (supabase) {
        if (photo) {
          const ext = photo.name.split('.').pop()?.toLowerCase() || 'jpg';
          const path = `incoming/${crypto.randomUUID()}.${ext}`;
          const { error: uploadError } = await supabase.storage.from('quote-attachments').upload(path, photo, { upsert: false, contentType: photo.type });
          if (uploadError) throw uploadError;
          attachmentPath = path;
        }
        const payload = {
          customer_name: form.name.trim(), phone: normalizePhone(form.phone), city: form.city.trim(), district: form.district.trim(),
          room_type: form.room, curtain_type: form.curtainType, width_cm: form.width ? Number(form.width) : null,
          height_cm: form.height ? Number(form.height) : null, quantity: Number(form.quantity || 1), fabric_color: form.fabric.trim(),
          service_type: form.install, notes: form.notes.trim(), attachment_path: attachmentPath, status: 'جديد',
        };
        const { data, error: insertError } = await supabase.from('quote_requests').insert(payload).select('*').single();
        if (insertError) throw insertError;
        const msg = makeWhatsAppMessage({ ...payload, request_code: data.request_code });
        onSuccess({ ...data, whatsappMessage: msg }, true);
      } else {
        const local = { ...form, request_code: `LOCAL-${Date.now().toString().slice(-6)}`, created_at: new Date().toISOString(), status: 'جديد', attachment_name: photo?.name || null };
        const all = [local, ...localOrders()]; localStorage.setItem(localOrdersKey, JSON.stringify(all));
        onSuccess({ ...local, whatsappMessage: makeWhatsAppMessage({ ...local }) }, false);
      }
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  };
  return <section className="quote-section"><div className="quote-intro"><button className="back-link" onClick={onBack}><ArrowRight size={17}/> رجوع</button><span className="eyebrow">خطوة واحدة نحو ستائرك الجديدة</span><h1>طلب <em>تسعير</em></h1><p>اكتب التفاصيل المتوفرة لديك، وسيتواصل معك الفريق لاستكمال القياس والخامة والسعر.</p><div className="selected-product">{selected && <><img src={imageUrl(selected)} alt=""/><div><b>{selected.name}</b><small>{selected.category}</small></div></>}{!selected && <div className="selected-placeholder"><Ruler/><b>طلب ستائر حسب اختيارك</b><small>يمكنك تحديد النوع في النموذج</small></div>}</div><div className="privacy-inline"><ShieldCheck size={18}/> لا يوجد دفع إلكتروني؛ الطلب مخصص لإعداد عرض سعر.</div></div>
    <form className="quote-form" onSubmit={submit}><h3>بيانات التواصل</h3><div className="form-row"><Field label="الاسم الكامل *"><input required minLength="2" maxLength="100" value={form.name} onChange={e => update('name', e.target.value)} placeholder="اكتب اسمك"/></Field><Field label="رقم الجوال *"><input required type="tel" pattern="[0-9+() -]{7,20}" value={form.phone} onChange={e => update('phone', e.target.value)} placeholder="05xxxxxxxx"/></Field></div><div className="form-row"><Field label="المدينة"><input value={form.city} onChange={e => update('city', e.target.value)} placeholder="المدينة"/></Field><Field label="الحي"><input value={form.district} onChange={e => update('district', e.target.value)} placeholder="الحي"/></Field></div><h3>تفاصيل الستارة</h3><div className="form-row"><Field label="نوع الستارة"><select value={form.curtainType} onChange={e => update('curtainType', e.target.value)}>{[...new Set([form.curtainType, 'ستائر مخصصة','ستائر مودرن','ستائر كلاسيك','ستائر بلاك أوت','ستائر شفافة','ستائر رول','ستائر كهربائية ذكية','ستائر مجالس وصالات','ستائر تاب توب Tab Top','ستائر ريبـل فولد Ripple Fold','ستائر جروميت Grommet','ستائر رود بوكيت Rod Pocket','جوبلت بليت Goblet Pleat','دبل بنش بليت Double Pinch Pleat','تريبل بنش بليت Triple Pinch Pleat','بنسل بليت Pencil Pleat','إنفرتد بليت Inverted Pleat','يورو فان بليت Euro Fan Pleat','تاي توب Tie Top','فلات بانل Flat Panel'])].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="مكان الاستخدام"><select value={form.room} onChange={e => update('room', e.target.value)}>{['غرفة نوم','مجلس','صالة','مكتب','مطبخ','مجلس وصالة','أخرى'].map(x => <option key={x}>{x}</option>)}</select></Field></div><div className="form-row"><Field label="العرض (سم)"><input type="number" min="1" step="0.1" value={form.width} onChange={e => update('width', e.target.value)} placeholder="مثال: 250"/></Field><Field label="الارتفاع (سم)"><input type="number" min="1" step="0.1" value={form.height} onChange={e => update('height', e.target.value)} placeholder="مثال: 280"/></Field><Field label="عدد النوافذ"><input type="number" min="1" max="100" value={form.quantity} onChange={e => update('quantity', e.target.value)}/></Field></div><div className="form-row"><Field label="الخامة أو اللون المفضل"><input value={form.fabric} onChange={e => update('fabric', e.target.value)} placeholder="مثال: بيج، كتان، بلاك أوت"/></Field><Field label="الخدمة المطلوبة"><select value={form.install} onChange={e => update('install', e.target.value)}><option>تفصيل وتركيب</option><option>تفصيل فقط</option><option>تركيب فقط</option><option>معاينة وقياس</option><option>استشارة</option></select></Field></div><Field label="صورة النافذة (اختياري)"><label className="file-picker"><ImagePlus size={19}/><span>{photo ? photo.name : 'اضغط لاختيار صورة من جهازك'}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setPhoto(e.target.files?.[0] || null)}/></label></Field><Field label="ملاحظات إضافية"><textarea rows="4" value={form.notes} onChange={e => update('notes', e.target.value)} placeholder="عدد الطبقات، نوع المسار، لون محدد أو أي تفاصيل أخرى…"/></Field>{error && <div className="error-box">{error}</div>}<button className="btn-primary full" disabled={busy}>{busy ? 'جارٍ إرسال الطلب…' : 'حفظ الطلب وفتح واتساب'} <Send size={17}/></button><small className="form-note">{isCloudConfigured ? 'سيتم حفظ الطلب في قاعدة البيانات السحابية ثم يمكنك إرسال ملخصه عبر واتساب.' : 'وضع معاينة: يُحفظ الطلب على هذا الجهاز فقط. فعّل Supabase لاستقبال الطلبات من جميع العملاء.'}</small></form>
  </section>;
}
function Field({ label, children }) { return <div className="form-field"><span>{label}</span>{children}</div>; }
function makeWhatsAppMessage(o) { return `طلب تسعير جديد - STYLE HOME CURTAINS\nرقم الطلب: ${o.request_code || 'قيد التسجيل'}\nالاسم: ${o.customer_name || o.name}\nالجوال: ${o.phone}\nالمدينة: ${o.city || 'غير محدد'} - الحي: ${o.district || 'غير محدد'}\nالنوع: ${o.curtain_type || o.curtainType || o.product}\nالمكان: ${o.room_type || o.room}\nالعرض: ${o.width_cm ?? o.width ?? 'غير محدد'} سم\nالارتفاع: ${o.height_cm ?? o.height ?? 'غير محدد'} سم\nعدد النوافذ: ${o.quantity || 1}\nالخامة/اللون: ${o.fabric_color || o.fabric || 'غير محدد'}\nالخدمة: ${o.service_type || o.install}\nملاحظات: ${o.notes || 'لا توجد'}`; }
function SuccessPage({ order, go }) { const msg = order?.whatsappMessage || ''; return <section className="success-page"><div className="success-mark"><Check size={34}/></div><span className="eyebrow">STYLE HOME CURTAINS</span><h1>تم تسجيل طلبك</h1><p>رقم طلبك: <b>{order?.request_code || '—'}</b></p>{order?.remote ? <p>حُفظ طلبك في النظام. أرسل تفاصيله إلى فريق ستايل هوم عبر واتساب لإكمال التواصل.</p> : <p>هذه معاينة محلية فقط؛ بعد ربط قاعدة البيانات ستصل الطلبات إلى لوحة الإدارة من أي جهاز.</p>}<a className="btn-primary" href={whatsapp(msg)} target="_blank" rel="noreferrer">إرسال تفاصيل الطلب عبر واتساب <MessageCircle size={17}/></a><button className="btn-outline" onClick={() => go('home')}>العودة للرئيسية</button></section>; }

function AboutPage({ go }) { return <section className="page-section about-section"><span className="eyebrow">من نحن</span><h1>ستايل هوم… <em>لأن بيتك يستحق الأفضل</em></h1><p>في ستايل هوم للستائر والكنب نهتم بتفاصيل النوافذ التي تصنع فرقاً في جمال المكان وراحته. نقدم تفصيل وتركيب الستائر المودرن والكلاسيكية، والستائر الكهربائية الذكية، وستائر الواي فاي والتحكم بالجوال والريموت، وستائر الرول والبلاك أوت والشفافة، مع حلول تناسب الصالات والمجالس وغرف النوم.</p><p>كما نوفر الكنب المودرن وجميع أنواع الكنب والصوفا للمجالس والصالات وغرف المعيشة، بتصاميم عصرية وأقمشة متنوعة. هدفنا تقديم جودة مميزة، وتصاميم راقية، وحلول عملية تضيف لمنزلك لمسة من الفخامة والراحة.</p><div className="about-gallery"><img src="/images/curtain-classic-beige.webp" alt="ستائر كلاسيكية"/><img src="/images/curtain-living-room.webp" alt="ستائر للصالة"/><img src="/images/curtain-wave.webp" alt="ستائر ويفي"/></div><button className="btn-primary" onClick={() => go('catalog')}>شاهد معرض الستائر <ArrowLeft size={17}/></button></section>; }
function ContactPage({ openQuote }) { return <section className="page-section contact-section"><span className="eyebrow">نحن هنا لمساعدتك</span><h1>تواصل مع <em>ستايل هوم</em></h1><p>للاستفسارات أو حجز معاينة وطلب التسعير، تواصل معنا مباشرة.</p><div className="contact-grid"><button onClick={() => call(PHONE_PRIMARY)}><Phone/><b>{PHONE_PRIMARY}</b><small>اتصال مباشر</small></button><button onClick={() => call(PHONE_SECONDARY)}><Phone/><b>{PHONE_SECONDARY}</b><small>اتصال مباشر</small></button><a href={whatsapp()} target="_blank" rel="noreferrer"><MessageCircle/><b>واتساب</b><small>راسلنا الآن</small></a></div><button className="btn-primary" onClick={() => openQuote(null)}>اطلب تسعير ستائرك <ArrowLeft size={17}/></button></section>; }
function PrivacyPage() { return <section className="page-section about-section"><span className="eyebrow">الخصوصية</span><h1>سياسة <em>الخصوصية</em></h1><p>تُستخدم المعلومات التي يقدمها العميل (مثل الاسم ورقم الهاتف والمقاسات والصور) للرد على طلب التسعير والتواصل بشأن خدمات ستايل هوم فقط. لا تُعرض بيانات الطلبات للعامة، وتقتصر مشاهدتها وتحديثها على حسابات الإدارة المصرح لها.</p><p>يجب على إدارة المحل حماية بيانات الدخول وعدم مشاركة مفاتيح الخدمة السرية. يمكن للعميل التواصل مع المحل لطلب تصحيح بياناته أو حذفها.</p><p className="subtle-note">هذه صياغة أولية، وينبغي مراجعتها وفق أنظمة حماية البيانات المعمول بها في بلد تشغيل النشاط قبل النشر العام.</p></section>; }

function AdminLogin({ ready, notice, onLogin }) {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [showPassword, setShowPassword] = useState(false);
  const submit = async (e) => { e.preventDefault(); setError(''); setBusy(true); try { await onLogin(email.trim(), password); } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); } };
  return <section className="admin-login-page"><form className="admin-login-card" onSubmit={submit}><div className="admin-lock"><ShieldCheck size={29}/></div><span className="eyebrow">منطقة خاصة</span><h1>دخول <em>الإدارة</em></h1><p>لوحة إدارة منتجات وطلبات ستايل هوم.</p>{!isCloudConfigured && <div className="warning-box">إعداد قاعدة البيانات غير مكتمل. افتح ملف <b>دليل_التشغيل_والنشر_AR.md</b> داخل الحزمة لإعداد Supabase.</div>}{notice && <div className="warning-box">{notice}</div>}<Field label="البريد الإلكتروني"><input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@example.com"/></Field><Field label="كلمة المرور"><div className="password-field"><input type={showPassword ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)}/><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></Field>{error && <div className="error-box">{error}</div>}<button className="btn-primary full" disabled={busy || !ready || !isCloudConfigured}>{busy ? 'جارٍ التحقق…' : 'تسجيل الدخول'} <LogIn size={17}/></button><small>لا يوجد رمز دخول افتراضي. تُنشأ حسابات الإدارة يدوياً من Supabase.</small></form></section>;
}

function AdminDashboard({ user, products, orders, notice, tab, setTab, refresh, onLogout, onNotice }) {
  const [saving, setSaving] = useState(false);
  const [productForm, setProductForm] = useState({ name: '', category: 'مودرن', description: '', badge: '', imageUrl: '', featured: false });
  const [productFile, setProductFile] = useState(null);
  const [editing, setEditing] = useState(null);
  const [orderDrafts, setOrderDrafts] = useState({});
  const [searchOrders, setSearchOrders] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const activeOrders = orders.filter(o => `${o.customer_name} ${o.phone} ${o.request_code} ${o.curtain_type}`.toLowerCase().includes(searchOrders.toLowerCase()));
  const updateOrderDraft = (id, field, value) => setOrderDrafts(prev => ({ ...prev, [id]: { ...(prev[id] || {}), [field]: value } }));
  const saveOrder = async (order) => {
    const draft = orderDrafts[order.id] || {};
    const { error } = await supabase.from('quote_requests').update({ status: draft.status ?? order.status, admin_price: draft.admin_price === undefined ? order.admin_price : (draft.admin_price === '' ? null : Number(draft.admin_price)), admin_notes: draft.admin_notes ?? order.admin_notes ?? '' }).eq('id', order.id);
    if (error) onNotice(friendlyError(error)); else { onNotice('تم تحديث الطلب بنجاح.'); refresh(); }
  };
  const uploadProductImage = async () => {
    if (!productFile) return productForm.imageUrl.trim();
    const ext = productFile.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `catalog/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from('product-images').upload(filePath, productFile, { upsert: false, contentType: productFile.type });
    if (error) throw error;
    return supabase.storage.from('product-images').getPublicUrl(filePath).data.publicUrl;
  };
  const saveProduct = async (e) => {
    e.preventDefault(); setSaving(true); onNotice('');
    try {
      const image_url = await uploadProductImage();
      if (!image_url) throw new Error('أضف صورة للمنتج أو رابط صورة.');
      const payload = { name: productForm.name.trim(), category: productForm.category, description: productForm.description.trim(), image_url, badge: productForm.badge.trim(), is_featured: productForm.featured, is_active: true, sort_order: products.length + 1 };
      const { error } = await supabase.from('products').insert(payload);
      if (error) throw error;
      setProductForm({ name: '', category: 'مودرن', description: '', badge: '', imageUrl: '', featured: false }); setProductFile(null); onNotice('تمت إضافة المنتج.'); refresh();
    } catch (err) { onNotice(friendlyError(err)); }
    finally { setSaving(false); }
  };
  const deleteProduct = async (product) => {
    if (!window.confirm(`حذف المنتج «${product.name}»؟`)) return;
    const { error } = await supabase.from('products').delete().eq('id', product.id);
    onNotice(error ? friendlyError(error) : 'تم حذف المنتج.'); if (!error) refresh();
  };
  const updateProductActive = async (product, active) => {
    const { error } = await supabase.from('products').update({ is_active: active }).eq('id', product.id);
    onNotice(error ? friendlyError(error) : 'تم تحديث ظهور المنتج.'); if (!error) refresh();
  };
  const saveEditProduct = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      let image_url = editing.imageUrl || imageUrl(editing);
      if (editing.imageFile) { const ext = editing.imageFile.name.split('.').pop()?.toLowerCase() || 'jpg'; const path = `catalog/${crypto.randomUUID()}.${ext}`; const { error: uploadError } = await supabase.storage.from('product-images').upload(path, editing.imageFile, { upsert: false, contentType: editing.imageFile.type }); if (uploadError) throw uploadError; image_url = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl; }
      const patch = { name: editing.name.trim(), category: editing.category, description: editing.description.trim(), image_url, badge: editing.badge.trim(), is_featured: editing.featured };
      const { error } = await supabase.from('products').update(patch).eq('id', editing.id);
      if (error) throw error; setEditing(null); onNotice('تم حفظ تعديلات المنتج.'); refresh();
    } catch (err) { onNotice(friendlyError(err)); }
    finally { setSaving(false); }
  };
  const getAttachment = async (path) => {
    const { data, error } = await supabase.storage.from('quote-attachments').createSignedUrl(path, 120);
    if (error) { onNotice(friendlyError(error)); return; } window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };
  return <section className="admin-page">
    <div className="admin-top"><div><span className="eyebrow">مرحباً {user?.displayName || user?.email}</span><h1>لوحة <em>الإدارة</em></h1><p>إدارة منتجات المعرض وطلبات العملاء من مكان واحد.</p></div><button className="btn-outline" onClick={onLogout}><LogOut size={16}/> خروج</button></div>
    {notice && <div className="admin-notice">{notice}</div>}
    <div className="admin-stat-grid"><div><ClipboardList/><b>{orders.length}</b><span>إجمالي الطلبات</span></div><div><Clock3/><b>{orders.filter(o => o.status === 'جديد').length}</b><span>طلبات جديدة</span></div><div><Package/><b>{products.filter(p => p.active).length}</b><span>منتجات ظاهرة</span></div></div>
    <div className="admin-tabs"><button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>طلبات التسعير</button><button className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>إدارة المنتجات</button></div>
    {tab === 'orders' && <div className="admin-content"><div className="admin-list-head"><h2>طلبات العملاء</h2><input value={searchOrders} onChange={e => setSearchOrders(e.target.value)} placeholder="بحث بالاسم أو رقم الطلب"/></div>{activeOrders.length === 0 ? <p className="empty-state">لا توجد طلبات تطابق البحث.</p> : activeOrders.map(order => { const draft = orderDrafts[order.id] || {}; return <article className="admin-order-card" key={order.id}><div className="order-heading"><div><b>{order.customer_name}</b><small>{order.request_code} · {dateLabel(order.created_at)}</small></div><a href={`tel:${order.phone}`}><Phone size={16}/>{order.phone}</a></div><div className="order-details-grid"><span><small>نوع الستارة</small><b>{order.curtain_type}</b></span><span><small>المكان</small><b>{order.room_type || '—'}</b></span><span><small>المقاس</small><b>{order.width_cm || '—'} × {order.height_cm || '—'} سم</b></span><span><small>عدد النوافذ</small><b>{order.quantity}</b></span><span><small>الخدمة</small><b>{order.service_type}</b></span><span><small>الموقع</small><b>{[order.city, order.district].filter(Boolean).join(' / ') || '—'}</b></span></div>{order.fabric_color && <p>الخامة واللون: {order.fabric_color}</p>}{order.notes && <p>ملاحظات العميل: {order.notes}</p>}<div className="admin-order-controls"><Field label="حالة الطلب"><select value={draft.status ?? order.status} onChange={e => updateOrderDraft(order.id, 'status', e.target.value)}>{requestStatuses.map(s => <option key={s}>{s}</option>)}</select></Field><Field label="عرض السعر (ريال سعودي)"><input type="number" min="0" step="0.01" value={draft.admin_price ?? order.admin_price ?? ''} onChange={e => updateOrderDraft(order.id, 'admin_price', e.target.value)} placeholder="السعر بعد المعاينة"/></Field><Field label="ملاحظات الإدارة"><input value={draft.admin_notes ?? order.admin_notes ?? ''} onChange={e => updateOrderDraft(order.id, 'admin_notes', e.target.value)} placeholder="تُرسل للعميل عند التواصل"/></Field></div><div className="order-actions"><button className="btn-primary small" onClick={() => saveOrder(order)}>حفظ التحديث <Check size={15}/></button><a className="btn-outline small" href={whatsapp(`مرحباً ${order.customer_name}، بخصوص طلبكم رقم ${order.request_code} من ستايل هوم، ${order.admin_price ? `عرض السعر المبدئي ${order.admin_price} ريال سعودي. ` : ''}${order.admin_notes || ''}`)} target="_blank" rel="noreferrer"><MessageCircle size={15}/> مراسلة العميل</a>{order.attachment_path && <button className="btn-outline small" onClick={() => getAttachment(order.attachment_path)}><Eye size={15}/> صورة العميل</button>}</div></article>; })}</div>}
    {tab === 'products' && <div className="admin-content"><h2>إضافة منتج جديد</h2><form className="admin-product-form" onSubmit={saveProduct}><Field label="اسم المنتج"><input required value={productForm.name} onChange={e => setProductForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: ستائر ريبـل فولد"/></Field><Field label="التصنيف"><select value={productForm.category} onChange={e => setProductForm(p => ({ ...p, category: e.target.value }))}>{categories.filter(c => c !== 'الكل').map(c => <option key={c}>{c}</option>)}</select></Field><Field label="وصف المنتج"><textarea required rows="3" value={productForm.description} onChange={e => setProductForm(p => ({ ...p, description: e.target.value }))} placeholder="وصف واضح للخامة وطريقة الاستخدام…"/></Field><Field label="شارة اختيارية"><input value={productForm.badge} onChange={e => setProductForm(p => ({ ...p, badge: e.target.value }))} placeholder="جديد / الأكثر طلباً"/></Field><Field label="صورة المنتج (يفضل WebP أو JPG)"><label className="file-picker"><Upload size={18}/><span>{productFile?.name || 'اختر صورة من الجهاز'}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setProductFile(e.target.files?.[0] || null)}/></label><input value={productForm.imageUrl} onChange={e => setProductForm(p => ({ ...p, imageUrl: e.target.value }))} placeholder="أو رابط صورة مباشر"/></Field><label className="checkbox-line"><input type="checkbox" checked={productForm.featured} onChange={e => setProductForm(p => ({ ...p, featured: e.target.checked }))}/> إظهار في المختارات الرئيسية</label><button className="btn-primary" disabled={saving}>{saving ? 'جارٍ الحفظ…' : 'إضافة المنتج'} <Plus size={16}/></button></form><div className="admin-list-head"><h2>المنتجات الحالية</h2><button className="btn-outline small" onClick={() => setShowInactive(!showInactive)}>{showInactive ? 'إخفاء المعطّل' : 'عرض المعطّل'}</button></div><div className="admin-products-list">{products.filter(p => showInactive || p.active).map(product => <div className="admin-product-row" key={product.id}>{editing?.id === product.id ? <form className="edit-product-form" onSubmit={saveEditProduct}><input required value={editing.name} onChange={e => setEditing(p => ({ ...p, name: e.target.value }))}/><select value={editing.category} onChange={e => setEditing(p => ({ ...p, category: e.target.value }))}>{categories.filter(c => c !== 'الكل').map(c => <option key={c}>{c}</option>)}</select><textarea value={editing.description} onChange={e => setEditing(p => ({ ...p, description: e.target.value }))}/><label className="file-picker"><ImagePlus size={16}/><span>{editing.imageFile?.name || 'استبدال صورة المنتج'}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setEditing(p => ({ ...p, imageFile: e.target.files?.[0] || null }))}/></label><input value={editing.badge} onChange={e => setEditing(p => ({ ...p, badge: e.target.value }))} placeholder="شارة"/><label><input type="checkbox" checked={editing.featured} onChange={e => setEditing(p => ({ ...p, featured: e.target.checked }))}/> مميز</label><button className="btn-primary small" disabled={saving}>حفظ</button><button type="button" className="btn-outline small" onClick={() => setEditing(null)}>إلغاء</button></form> : <><img src={imageUrl(product)} alt=""/><div className="admin-product-info"><b>{product.name}</b><small>{product.category} · {product.active ? 'ظاهر للعميل' : 'مخفي'}</small></div><button className="icon-action" title="تعديل" onClick={() => setEditing({ ...product })}><Pencil size={17}/></button><button className="icon-action" title={product.active ? 'إخفاء' : 'إظهار'} onClick={() => updateProductActive(product, !product.active)}>{product.active ? <EyeOff size={17}/> : <Eye size={17}/>}</button><button className="icon-action danger" title="حذف" onClick={() => deleteProduct(product)}><Trash2 size={17}/></button></>}</div>)}</div></div>}
  </section>;
}

createRoot(document.getElementById('root')).render(<App/>);

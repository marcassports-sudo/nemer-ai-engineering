
import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const db = url && key ? createClient(url, key) : null;

const emptyForm = {
  name: '', category: '', sku: '', quantity: '1',
  unit: 'piece', unit_price: '', min_quantity: '',
  supplier_name: '', storage_location: '', image_url: '',
  length_mm: '', width_mm: '', height_mm: '',
  outer_diameter_mm: '', inner_diameter_mm: '',
  thickness_mm: '', weight_kg: '', material_type: '',
  load_capacity_kg: '', notes: ''
};

const dimensions = [
  ['length_mm', 'الطول (mm)'],
  ['width_mm', 'العرض (mm)'],
  ['height_mm', 'الارتفاع (mm)'],
  ['outer_diameter_mm', 'القطر الخارجي (mm)'],
  ['inner_diameter_mm', 'القطر الداخلي (mm)'],
  ['thickness_mm', 'السماكة (mm)'],
  ['weight_kg', 'الوزن (kg)'],
  ['load_capacity_kg', 'الحمولة القصوى (kg)']
];

const numericFields = [
  'quantity', 'unit_price', 'min_quantity',
  'length_mm', 'width_mm', 'height_mm',
  'outer_diameter_mm', 'inner_diameter_mm',
  'thickness_mm', 'weight_kg', 'load_capacity_kg'
];

const modules = [
  { id: 'home', icon: '🏠', title: 'Dashboard', subtitle: 'الرئيسية' },
  { id: 'inventory', icon: '📦', title: 'Inventory', subtitle: 'إدارة المخزون' },
  { id: 'ai', icon: '🧠', title: 'AI Engineering', subtitle: 'المساعد الهندسي' },
  { id: 'cad', icon: '📐', title: 'CAD Studio', subtitle: 'التصميم الهندسي' },
  { id: 'biomechanics', icon: '⚙️', title: 'Biomechanics', subtitle: 'تحليل الحركة' },
  { id: 'manufacturing', icon: '🏭', title: 'Manufacturing', subtitle: 'التصنيع' },
  { id: 'cost', icon: '💰', title: 'Cost Analysis', subtitle: 'تحليل التكاليف' }
];

export default function App() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [materials, setMaterials] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [customSpecs, setCustomSpecs] = useState([]);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('الكل');
  const [activePage, setActivePage] = useState('home');

  const [aiInput, setAiInput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessages, setAiMessages] = useState([
    {
      role: 'assistant',
      content: 'مرحباً بك في NEMER AI ENGINEERING. أنا مساعدك الهندسي. كيف يمكنني مساعدتك؟'
    }
  ]);

  // CAD Studio
  const [cadFileName, setCadFileName] = useState('NEMER_New_Drawing');
  const [cadMessage, setCadMessage] = useState('');

  useEffect(() => {
    if (!db) return;

    db.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data } = db.auth.onAuthStateChange((_, s) => {
      setSession(s);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  async function login(e) {
    e.preventDefault();

    const { error } = await db.auth.signInWithPassword({
      email,
      password
    });

    setMessage(error ? error.message : '');
  }

  async function loadMaterials() {
    const { data, error } = await db
      .from('raw_materials')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setMessage(error.message);
    else setMaterials(data || []);
  }

  useEffect(() => {
    if (session) loadMaterials();
  }, [session]);

  function updateField(field, value) {
    setForm(previous => ({ ...previous, [field]: value }));
  }

  function addCustomSpec() {
    setCustomSpecs(previous => [
      ...previous,
      { name: '', value: '' }
    ]);
  }

  function updateCustomSpec(index, field, value) {
    setCustomSpecs(previous =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function removeCustomSpec(index) {
    setCustomSpecs(previous =>
      previous.filter((_, i) => i !== index)
    );
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setCustomSpecs([]);
    setMessage('');
  }

  function startEdit(item) {
    const nextForm = { ...emptyForm };

    nextForm.name = item.material_name || '';
    nextForm.category = item.category || '';
    nextForm.sku = item.sku || '';
    nextForm.quantity = item.quantity ?? '0';
    nextForm.unit = item.unit || 'piece';
    nextForm.unit_price = item.unit_price ?? '';
    nextForm.min_quantity = item.min_quantity ?? '';
    nextForm.supplier_name = item.supplier_name || '';
    nextForm.storage_location = item.storage_location || '';
    nextForm.image_url = item.image_url || '';
    nextForm.material_type = item.material_type || '';
    nextForm.notes = item.notes || '';

    dimensions.forEach(([field]) => {
      nextForm[field] = item[field] ?? '';
    });

    setForm(nextForm);

    setCustomSpecs(
      Object.entries(item.specifications || {}).map(([name, value]) => ({
        name,
        value: String(value ?? '')
      }))
    );

    setEditingId(item.id);
    setMessage('أنت الآن تعدّل بيانات: ' + item.material_name);

    document.getElementById('inventory-form')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  async function deleteMaterial(item) {
    const confirmed = window.confirm(
      'هل أنت متأكد من حذف الصنف "' +
      item.material_name +
      '"؟ لا يمكن التراجع عن هذا الحذف.'
    );

    if (!confirmed) return;

    const { error } = await db
      .from('raw_materials')
      .delete()
      .eq('id', item.id);

    if (error) {
      setMessage('تعذر الحذف: ' + error.message);
    } else {
      if (editingId === item.id) cancelEdit();
      setMessage('تم حذف الصنف بنجاح');
      await loadMaterials();
    }
  }

  async function saveMaterial(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const specifications = {};

    customSpecs.forEach(item => {
      if (item.name.trim()) {
        specifications[item.name.trim()] = item.value;
      }
    });

    const record = {
      material_name: form.name.trim(),
      category: form.category.trim() || 'غير مصنف',
      unit: form.unit.trim() || 'piece',
      sku: form.sku || null,
      supplier_name: form.supplier_name || null,
      storage_location: form.storage_location || null,
      image_url: form.image_url || null,
      material_type: form.material_type || null,
      notes: form.notes || null,
      specifications
    };

    numericFields.forEach(field => {
      record[field] = form[field] === ''
        ? null
        : Number(form[field]);
    });

    let result;

    if (editingId !== null) {
      result = await db
        .from('raw_materials')
        .update(record)
        .eq('id', editingId);
    } else {
      result = await db
        .from('raw_materials')
        .insert(record);
    }

    setSaving(false);

    if (result.error) {
      setMessage('حدث خطأ: ' + result.error.message);
    } else {
      const wasEditing = editingId !== null;

      setForm(emptyForm);
      setCustomSpecs([]);
      setEditingId(null);

      setMessage(wasEditing
        ? 'تم تعديل الصنف بنجاح'
        : 'تمت إضافة القطعة بنجاح');

      await loadMaterials();
    }
  }

  async function sendAIMessage(e) {
    e.preventDefault();

    const question = aiInput.trim();

    if (!question || aiBusy) return;

    const updatedMessages = [
      ...aiMessages,
      { role: 'user', content: question }
    ];

    setAiMessages(updatedMessages);
    setAiInput('');
    setAiBusy(true);

    const inventoryContext = materials.map(item => ({
      name: item.material_name,
      category: item.category,
      sku: item.sku,
      quantity: item.quantity,
      unit: item.unit,
      dimensions: {
        length_mm: item.length_mm,
        width_mm: item.width_mm,
        height_mm: item.height_mm,
        outer_diameter_mm: item.outer_diameter_mm,
        inner_diameter_mm: item.inner_diameter_mm,
        thickness_mm: item.thickness_mm,
        weight_kg: item.weight_kg,
        load_capacity_kg: item.load_capacity_kg
      },
      material_type: item.material_type,
      specifications: item.specifications
    }));

    const conversation = updatedMessages
      .slice(-12)
      .map(item =>
        (item.role === 'user' ? 'المستخدم: ' : 'المساعد: ') +
        item.content
      )
      .join('\n\n');

    const fullMessage = `
أنت NEMER AI ENGINEERING.
أنت مساعد هندسي متخصص في تصميم وتصنيع الأجهزة الرياضية.

سياق المخزون الحالي:
${JSON.stringify(inventoryContext)}

المحادثة:
${conversation}

أجب باللغة العربية الواضحة.
كن دقيقاً ومنهجياً.
لا تخترع قياسات أو نتائج اختبارات.
ميّز بين الاقتراح الهندسي والتصميم المعتمد للتصنيع.
لا تدّع أنك أنشأت ملف CAD أو نفذت تصميماً فعلياً ما لم يحدث ذلك.
عند نقص المعلومات، اسأل المستخدم عنها.
`;

    try {
      const { data, error } = await db.functions.invoke(
        'nemer-ai-assistant',
        {
          body: { message: fullMessage }
        }
      );

      if (error) throw error;

      if (!data?.answer) {
        throw new Error('لم يصل رد من المساعد الذكي');
      }

      setAiMessages(previous => [
        ...previous,
        { role: 'assistant', content: data.answer }
      ]);

    } catch (error) {
      console.error('NEMER AI error:', error);

      setAiMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          content: 'تعذر الاتصال بالمساعد الذكي. يرجى المحاولة مرة أخرى. تفاصيل الخطأ: ' +
            (error.message || 'خطأ غير معروف')
        }
      ]);
    } finally {
      setAiBusy(false);
    }
  }

  function clearAIChat() {
    setAiMessages([
      {
        role: 'assistant',
        content: 'بدأنا محادثة جديدة. كيف يمكنني مساعدتك في التصميم والهندسة؟'
      }
    ]);
  }

  // إنشاء ملف DXF فارغ بصيغة AutoCAD R12
  function createBlankDXF() {
    const cleanName = cadFileName
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/^_+|_+$/g, '');

    if (!cleanName) {
      setCadMessage('يرجى كتابة اسم صالح للملف.');
      return;
    }

    const dxfContent = [
      '0',
      'SECTION',
      '2',
      'HEADER',
      '9',
      '$ACADVER',
      '1',
      'AC1009',
      '0',
      'ENDSEC',
      '0',
      'SECTION',
      '2',
      'ENTITIES',
      '0',
      'ENDSEC',
      '0',
      'EOF'
    ].join('\r\n');

    const blob = new Blob(
      [dxfContent],
      { type: 'application/dxf;charset=utf-8' }
    );

    const fileURL = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = fileURL;
    link.download = cleanName + '.dxf';
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(fileURL), 2000);

    setCadMessage(
      'تم تجهيز ملف DXF فارغ باسم ' +
      cleanName +
      '.dxf. ابحث عنه في تطبيق الملفات على جهازك.'
    );
  }

  function navigate(page) {
    setActivePage(page);
    setMessage('');
  }

  const categories = [
    'الكل',
    ...new Set(
      materials
        .map(item => item.category)
        .filter(Boolean)
    )
  ];

  const filteredMaterials = materials.filter(item => {
    const search = searchTerm.trim().toLowerCase();

    const matchesSearch = !search ||
      (item.material_name || '').toLowerCase().includes(search) ||
      (item.sku || '').toLowerCase().includes(search) ||
      (item.category || '').toLowerCase().includes(search);

    const matchesCategory =
      categoryFilter === 'الكل' ||
      item.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  if (!db) {
    return (
      <main className="screen">
        <h1>NEMER AI ENGINEERING</h1>
        <p>يرجى إعداد اتصال Supabase في إعدادات الاستضافة.</p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="screen">
        <form className="login" onSubmit={login}>
          <h1>NEMER <span>AI</span></h1>
          <p>ENGINEERING WORKSPACE</p>
          <h2>تسجيل الدخول</h2>

          <input
            type="email"
            placeholder="البريد الإلكتروني"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="كلمة المرور"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />

          <button>دخول</button>
          {message && <p>{message}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="dashboard">

      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <h1>NEMER <span>AI</span></h1>
          <p>ENGINEERING WORKSPACE</p>
        </div>

        <button onClick={() => db.auth.signOut()}>
          تسجيل الخروج
        </button>
      </header>

      <nav style={{
        display: 'flex',
        gap: '8px',
        overflowX: 'auto',
        padding: '12px 0',
        margin: '15px 0',
        borderBottom: '1px solid #344454'
      }}>
        {modules.map(module => (
          <button
            key={module.id}
            type="button"
            onClick={() => navigate(module.id)}
            style={{
              flexShrink: 0,
              padding: '11px 15px',
              borderRadius: '9px',
              border: '1px solid #344454',
              background: activePage === module.id
                ? '#254b6b'
                : '#172431',
              color: '#ffffff',
              cursor: 'pointer',
              fontWeight: activePage === module.id
                ? 'bold'
                : 'normal'
            }}
          >
            {module.icon} {module.subtitle}
          </button>
        ))}
      </nav>

      {/* HOME PAGE */}
      {activePage === 'home' && (
        <section>
          <h2>لوحة التحكم الرئيسية</h2>
          <p>مرحباً بك في NEMER AI ENGINEERING</p>

          <div className="modules">
            {modules.filter(m => m.id !== 'home').map(module => (
              <article
                key={module.id}
                onClick={() => navigate(module.id)}
                style={{
                  cursor: 'pointer',
                  padding: '20px',
                  border: '1px solid #344454',
                  borderRadius: '12px'
                }}
              >
                <div style={{ fontSize: '30px' }}>
                  {module.icon}
                </div>
                <h3>{module.title}</h3>
                <p>{module.subtitle}</p>
              </article>
            ))}
          </div>

          <section style={{
            marginTop: '25px',
            padding: '18px',
            borderRadius: '12px',
            background: '#172431',
            color: '#ffffff'
          }}>
            <h3>حالة النظام</h3>
            <p>المخزون: {materials.length} صنف</p>
            <p>المساعد الذكي: متصل عبر Supabase Edge Function</p>
          </section>
        </section>
      )}

      {/* INVENTORY PAGE */}
      {activePage === 'inventory' && (
        <section className="inventory">
          <h2>📦 إدارة المخزون</h2>
          <p>إدارة المواد الخام والقطع والمواصفات الهندسية.</p>

          <h2 id="inventory-form">
            {editingId !== null
              ? 'تعديل بيانات الصنف'
              : 'إضافة قطعة جديدة للمخزون'}
          </h2>

          <form onSubmit={saveMaterial}>
            <h3>المعلومات الأساسية</h3>

            <input
              placeholder="اسم القطعة"
              value={form.name}
              onChange={e => updateField('name', e.target.value)}
              required
            />

            <input
              placeholder="التصنيف"
              value={form.category}
              onChange={e => updateField('category', e.target.value)}
            />

            <input
              placeholder="رقم القطعة الداخلي SKU"
              value={form.sku}
              onChange={e => updateField('sku', e.target.value)}
            />

            <input
              placeholder="وحدة القياس"
              value={form.unit}
              onChange={e => updateField('unit', e.target.value)}
            />

            <h3>المقاسات والأبعاد الهندسية</h3>

            <div className="field-grid">
              {dimensions.map(([field, label]) => (
                <label key={field}>
                  {label}
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    placeholder={label}
                    value={form[field]}
                    onChange={e => updateField(field, e.target.value)}
                  />
                </label>
              ))}
            </div>

            <h3>المواصفات الفنية</h3>

            <input
              placeholder="نوع المادة الخام"
              value={form.material_type}
              onChange={e => updateField('material_type', e.target.value)}
            />

            <h3>مواصفات إضافية من اختيارك</h3>

            {customSpecs.map((item, index) => (
              <div className="custom-row" key={index}>
                <input
                  placeholder="اسم المواصفة"
                  value={item.name}
                  onChange={e =>
                    updateCustomSpec(index, 'name', e.target.value)
                  }
                />

                <input
                  placeholder="القيمة"
                  value={item.value}
                  onChange={e =>
                    updateCustomSpec(index, 'value', e.target.value)
                  }
                />

                <button
                  type="button"
                  className="remove"
                  onClick={() => removeCustomSpec(index)}
                >
                  حذف
                </button>
              </div>
            ))}

            <button type="button" onClick={addCustomSpec}>
              + إضافة مواصفة جديدة
            </button>

            <h3>المخزون والشراء</h3>

            <div className="field-grid">
              <label>
                الكمية
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.quantity}
                  onChange={e => updateField('quantity', e.target.value)}
                  required
                />
              </label>

              <label>
                سعر الوحدة
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.unit_price}
                  onChange={e => updateField('unit_price', e.target.value)}
                />
              </label>

              <label>
                الحد الأدنى للمخزون
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.min_quantity}
                  onChange={e => updateField('min_quantity', e.target.value)}
                />
              </label>
            </div>

            <input
              placeholder="اسم المورد"
              value={form.supplier_name}
              onChange={e => updateField('supplier_name', e.target.value)}
            />

            <input
              placeholder="موقع التخزين"
              value={form.storage_location}
              onChange={e => updateField('storage_location', e.target.value)}
            />

            <input
              placeholder="رابط صورة القطعة"
              value={form.image_url}
              onChange={e => updateField('image_url', e.target.value)}
            />

            <textarea
              placeholder="ملاحظات إضافية"
              value={form.notes}
              onChange={e => updateField('notes', e.target.value)}
            />

            <button disabled={saving}>
              {saving
                ? 'جارٍ الحفظ...'
                : editingId !== null
                  ? 'حفظ التعديلات'
                  : 'حفظ القطعة في المخزون'}
            </button>

            {editingId !== null && (
              <button
                type="button"
                className="remove"
                onClick={cancelEdit}
              >
                إلغاء التعديل
              </button>
            )}
          </form>

          {message && <p className="message">{message}</p>}

          <h2>
            المخزون والبحث ({filteredMaterials.length} من {materials.length})
          </h2>

          <input
            type="search"
            placeholder="ابحث باسم القطعة أو SKU أو التصنيف..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />

          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            {categories.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          {filteredMaterials.map(item => (
            <article className="material" key={item.id}>
              <div>
                <b>{item.material_name}</b>
                <p>{item.category} · {item.sku || 'بدون SKU'}</p>
                <span>{item.quantity} {item.unit}</span>
              </div>

              <div className="item-actions">
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                >
                  ✏️ تعديل
                </button>

                <button
                  type="button"
                  className="remove"
                  onClick={() => deleteMaterial(item)}
                >
                  🗑️ حذف
                </button>
              </div>
            </article>
          ))}

          {filteredMaterials.length === 0 && (
            <p>لا توجد أصناف تطابق البحث.</p>
          )}
        </section>
      )}

      {/* AI ENGINEERING PAGE */}
      {activePage === 'ai' && (
        <section
          className="ai-chat"
          style={{
            background: '#101923',
            color: '#ffffff',
            padding: '20px',
            borderRadius: '14px',
            margin: '20px 0',
            border: '1px solid #344454'
          }}
        >
          <h2>🧠 NEMER AI ENGINEERING</h2>
          <p style={{ color: '#aab8c5' }}>
            مساعدك الهندسي الذكي
          </p>

          <button type="button" onClick={clearAIChat}>
            محادثة جديدة
          </button>

          <div style={{
            background: '#172431',
            borderRadius: '10px',
            padding: '12px',
            marginTop: '18px',
            minHeight: '180px',
            maxHeight: '420px',
            overflowY: 'auto'
          }}>
            {aiMessages.map((item, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  justifyContent: item.role === 'user'
                    ? 'flex-start'
                    : 'flex-end',
                  marginBottom: '12px'
                }}
              >
                <div style={{
                  maxWidth: '90%',
                  padding: '12px',
                  borderRadius: '10px',
                  background: item.role === 'user'
                    ? '#254b6b'
                    : '#26343f',
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  lineHeight: '1.7',
                  direction: 'rtl',
                  textAlign: 'right'
                }}>
                  <b style={{ display: 'block', marginBottom: '5px' }}>
                    {item.role === 'user' ? 'أنت' : 'NEMER AI'}
                  </b>
                  {item.content}
                </div>
              </div>
            ))}

            {aiBusy && (
              <p style={{ color: '#b8c6d3', direction: 'rtl' }}>
                NEMER AI يفكر الآن...
              </p>
            )}
          </div>

          <form
            onSubmit={sendAIMessage}
            style={{
              display: 'flex',
              gap: '8px',
              marginTop: '12px',
              alignItems: 'stretch'
            }}
          >
            <input
              type="text"
              value={aiInput}
              onChange={e => setAiInput(e.target.value)}
              placeholder="اكتب سؤالك الهندسي هنا..."
              disabled={aiBusy}
              style={{
                flex: 1,
                minWidth: 0,
                padding: '14px',
                borderRadius: '9px',
                border: '1px solid #526477',
                background: '#ffffff',
                color: '#111111',
                fontSize: '16px'
              }}
            />

            <button
              type="submit"
              disabled={aiBusy || !aiInput.trim()}
            >
              {aiBusy ? '...' : 'إرسال'}
            </button>
          </form>
        </section>
      )}

      {/* CAD STUDIO */}
      {activePage === 'cad' && (
        <section style={{
          padding: '22px',
          marginTop: '20px',
          border: '1px solid #344454',
          borderRadius: '14px',
          background: '#101923',
          color: '#ffffff'
        }}>
          <h2>📐 CAD Studio</h2>

          <p style={{ color: '#aab8c5' }}>
            مساحة إدارة ملفات التصميم الهندسي في NEMER AI ENGINEERING.
          </p>

          <div style={{
            marginTop: '22px',
            padding: '18px',
            border: '1px solid #344454',
            borderRadius: '12px',
            background: '#172431'
          }}>
            <h3>إنشاء ملف CAD جديد</h3>

            <p>
              أنشئ ملف DXF فارغاً كبداية للعمل على الرسومات الهندسية.
            </p>

            <label style={{ display: 'block', marginBottom: '8px' }}>
              اسم الملف
            </label>

            <input
              type="text"
              value={cadFileName}
              onChange={e => setCadFileName(e.target.value)}
              placeholder="اسم الملف"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '13px',
                borderRadius: '8px',
                marginBottom: '12px'
              }}
            />

            <button
              type="button"
              onClick={createBlankDXF}
              style={{
                padding: '13px 18px',
                borderRadius: '9px',
                cursor: 'pointer'
              }}
            >
              إنشاء وتنزيل ملف DXF
            </button>

            {cadMessage && (
              <p style={{
                marginTop: '15px',
                lineHeight: '1.7',
                overflowWrap: 'anywhere'
              }}>
                {cadMessage}
              </p>
            )}
          </div>

          <div style={{
            marginTop: '20px',
            padding: '18px',
            border: '1px solid #344454',
            borderRadius: '12px'
          }}>
            <h3>التكامل مع AutoCAD</h3>
            <p>صيغة الملفات الأولية: DXF</p>
            <p>برنامج العمل الحالي: AutoCAD Mobile</p>
            <p>الحالة: تجهيز أولي لإنشاء الملفات.</p>
          </div>

          <p style={{
            color: '#aab8c5',
            marginTop: '18px',
            lineHeight: '1.7'
          }}>
            ملاحظة: الملف الحالي فارغ، ولا يحتوي على تصميم جهاز أو أبعاد تصنيع.
          </p>
        </section>
      )}

      {/* FUTURE MODULES */}
      {['biomechanics', 'manufacturing', 'cost'].includes(activePage) && (
        <section style={{
          padding: '25px',
          marginTop: '20px',
          border: '1px solid #344454',
          borderRadius: '14px'
        }}>
          <h2>
            {modules.find(m => m.id === activePage)?.icon}{' '}
            {modules.find(m => m.id === activePage)?.title}
          </h2>

          <p>
            هذا القسم قيد التطوير ضمن منظومة NEMER AI ENGINEERING.
          </p>

          {activePage === 'biomechanics' && (
            <p>سيتم تجهيز مختبر تحليل الحركة والبايوميكانيك مستقبلاً.</p>
          )}

          {activePage === 'manufacturing' && (
            <p>سيتم تجهيز أدوات إدارة عمليات التصنيع والإنتاج.</p>
          )}

          {activePage === 'cost' && (
            <p>سيتم تجهيز حساب تكاليف المواد والإنتاج والتسعير.</p>
          )}
        </section>
      )}

      <footer style={{ marginTop: '30px' }}>
        NEMER AI ENGINEERING · PRIVATE
      </footer>

    </main>
  );
}

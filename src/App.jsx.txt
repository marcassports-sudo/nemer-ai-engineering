
import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

const db = url && key ? createClient(url, key) : null;

export default function App() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [materials, setMaterials] = useState([]);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [category, setCategory] = useState('Steel Tube');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!db) return;
    db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((_, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  async function login(e) {
    e.preventDefault();
    const { error } = await db.auth.signInWithPassword({
      email, password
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

  async function addMaterial(e) {
    e.preventDefault();
    const { error } = await db.from('raw_materials').insert({
      material_name: name,
      category,
      quantity: Number(quantity),
      unit: 'piece'
    });

    if (error) setMessage(error.message);
    else {
      setName('');
      setQuantity('1');
      setMessage('تمت إضافة المادة بنجاح');
      loadMaterials();
    }
  }

  if (!db) return <main className="screen">
    <h1>NEMER AI ENGINEERING</h1>
    <p>يرجى إعداد اتصال Supabase في إعدادات الاستضافة.</p>
  </main>;

  if (!session) return <main className="screen">
    <form className="login" onSubmit={login}>
      <h1>NEMER <span>AI</span></h1>
      <p>ENGINEERING WORKSPACE</p>
      <h2>تسجيل الدخول</h2>
      <input type="email" placeholder="البريد الإلكتروني"
        value={email} onChange={e => setEmail(e.target.value)} required />
      <input type="password" placeholder="كلمة المرور"
        value={password} onChange={e => setPassword(e.target.value)} required />
      <button>دخول</button>
      {message && <p>{message}</p>}
    </form>
  </main>;

  return <main className="dashboard">
    <header>
      <h1>NEMER <span>AI</span></h1>
      <button onClick={() => db.auth.signOut()}>تسجيل الخروج</button>
    </header>

    <h2>لوحة التحكم</h2>
    <p>مرحباً بك في مركز التصميم الهندسي</p>

    <section className="modules">
      <article>📦<h3>Raw Materials</h3><p>المخزون</p></article>
      <article>🧠<h3>AI Design Studio</h3><p>ابتكار الأجهزة</p></article>
      <article>📐<h3>3D CAD</h3><p>التصميم ثلاثي الأبعاد</p></article>
      <article>⚙️<h3>Biomechanics</h3><p>تحليل الحركة</p></article>
      <article>🏭<h3>Manufacturing</h3><p>التصنيع</p></article>
      <article>💰<h3>Cost Analysis</h3><p>التكلفة</p></article>
    </section>

    <section className="inventory">
      <h2>إضافة مادة إلى المخزون</h2>
      <form onSubmit={addMaterial}>
        <input placeholder="اسم المادة"
          value={name} onChange={e => setName(e.target.value)} required />
        <select value={category}
          onChange={e => setCategory(e.target.value)}>
          <option>Steel Tube</option>
          <option>Steel Sheet</option>
          <option>Round Bar</option>
          <option>Flat Bar</option>
          <option>Other</option>
        </select>
        <input type="number" min="0" step="0.01"
          value={quantity}
          onChange={e => setQuantity(e.target.value)} required />
        <button>إضافة للمخزون</button>
      </form>

      {message && <p>{message}</p>}

      <h2>المواد المسجلة ({materials.length})</h2>
      {materials.map(item => (
        <article className="material" key={item.id}>
          <b>{item.material_name}</b>
          <span>{item.category}</span>
          <span>{item.quantity} {item.unit}</span>
        </article>
      ))}
    </section>

    <footer>NEMER AI ENGINEERING · PRIVATE</footer>
  </main>;
}

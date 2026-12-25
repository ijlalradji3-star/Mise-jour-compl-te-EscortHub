import supabase from './db-client.js';
import { applyCors, getAuthUser, isAdminUser } from './_helpers.js';

const WRITABLE = [
  'nom',
  'age',
  'lieu',
  'pays',
  'categorie',
  'description',
  'langues',
  'disponibilite',
  'contact',
  'image',
  'status',
];

function sanitize(body) {
  const payload = {};
  WRITABLE.forEach((field) => {
    if (body[field] !== undefined && body[field] !== null && body[field] !== '') payload[field] = body[field];
  });
  if (payload.age !== undefined) payload.age = Number(payload.age);
  if (!Number.isFinite(payload.age)) delete payload.age;
  if (payload.status) payload.status = String(payload.status);
  return payload;
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;

  try {
    if (req.method === 'GET') {
      const scope = String(req.query.scope || 'public');
      let query = supabase.from('products').select('*');
      if (scope !== 'all') {
        query = query.eq('status', 'active');
      } else {
        const user = await getAuthUser(req);
        if (!(await isAdminUser(user))) {
          return res.status(403).json({ error: 'Accès administrateur requis' });
        }
      }
      const { data, error } = await query.order('created_at', { ascending: false }).limit(300);
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Authentification requise' });
      if (!(await isAdminUser(user))) {
        return res.status(403).json({ error: 'Accès administrateur requis' });
      }
      const body = req.body || {};
      if (!body.nom || !String(body.nom).trim()) {
        return res.status(400).json({ error: 'Le nom du profil est obligatoire' });
      }
      if (!body.lieu || !String(body.lieu).trim()) {
        return res.status(400).json({ error: 'La localisation est obligatoire' });
      }
      const payload = sanitize(body);
      payload.status = payload.status || 'active';
      const { data, error } = await supabase.from('products').insert(payload).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Authentification requise' });
      if (!(await isAdminUser(user))) {
        return res.status(403).json({ error: 'Accès administrateur requis' });
      }
      const body = req.body || {};
      if (!body.id) return res.status(400).json({ error: 'Identifiant manquant' });
      const payload = sanitize(body);
      delete payload.id;
      const { data, error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', body.id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Authentification requise' });
      if (!(await isAdminUser(user))) {
        return res.status(403).json({ error: 'Accès administrateur requis' });
      }
      const id = (req.body && req.body.id) || req.query.id;
      if (!id) return res.status(400).json({ error: 'Identifiant manquant' });
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Méthode non autorisée' });
  } catch (err) {
    console.error('API products error:', err);
    return res.status(500).json({ error: err.message || 'Erreur serveur' });
  }
}

import supabase from './db-client.js';
import { applyCors, getAuthUser, isAdminUser, ensureProfile } from './_helpers.js';

const WRITABLE = ['title', 'text', 'media_type', 'media_url', 'categorie', 'lieu', 'contact', 'status'];

function sanitize(body) {
  const payload = {};
  WRITABLE.forEach((field) => {
    if (body[field] !== undefined && body[field] !== null && body[field] !== '') payload[field] = body[field];
  });
  return payload;
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;

  try {
    if (req.method === 'GET') {
      const scope = String(req.query.scope || 'active');
      let query = supabase.from('ads').select('*');
      if (scope === 'all') {
        const user = await getAuthUser(req);
        if (!(await isAdminUser(user))) {
          return res.status(403).json({ error: 'Accès administrateur requis' });
        }
      } else {
        query = query.eq('status', 'active');
      }
      const { data, error } = await query.order('created_at', { ascending: false }).limit(60);
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Connectez-vous pour publier une annonce' });
      await ensureProfile(user);
      const body = req.body || {};
      if (!body.title || !String(body.title).trim()) {
        return res.status(400).json({ error: 'Le titre de l’annonce est obligatoire' });
      }
      if (!body.lieu || !String(body.lieu).trim()) {
        return res.status(400).json({ error: 'La localisation est obligatoire' });
      }
      const payload = sanitize(body);
      payload.title = String(body.title).slice(0, 120);
      payload.user_id = user.id;
      payload.status = 'pending';
      const { data, error } = await supabase.from('ads').insert(payload).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Authentification requise' });
      const body = req.body || {};
      if (!body.id) return res.status(400).json({ error: 'Identifiant manquant' });
      const admin = await isAdminUser(user);
      const payload = sanitize(body);
      delete payload.id;
      if (!admin) {
        const { data: existing } = await supabase
          .from('ads')
          .select('*')
          .eq('id', body.id)
          .maybeSingle();
        if (!existing || existing.user_id !== user.id) {
          return res.status(403).json({ error: 'Vous ne pouvez modifier que vos annonces' });
        }
        delete payload.status;
      }
      const { data, error } = await supabase
        .from('ads')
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
      const id = (req.body && req.body.id) || req.query.id;
      if (!id) return res.status(400).json({ error: 'Identifiant manquant' });
      const admin = await isAdminUser(user);
      if (!admin) {
        const { data: existing } = await supabase
          .from('ads')
          .select('user_id')
          .eq('id', id)
          .maybeSingle();
        if (!existing || existing.user_id !== user.id) {
          return res.status(403).json({ error: 'Suppression non autorisée' });
        }
      }
      const { error } = await supabase.from('ads').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Méthode non autorisée' });
  } catch (err) {
    console.error('API ads error:', err);
    return res.status(500).json({ error: err.message || 'Erreur serveur' });
  }
}

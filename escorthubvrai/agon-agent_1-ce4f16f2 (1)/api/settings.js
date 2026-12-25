import supabase from './db-client.js';
import { applyCors, getAuthUser, isAdminUser } from './_helpers.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('settings').select('*').order('key', { ascending: true });
      if (error) throw error;
      const map = {};
      (data || []).forEach((row) => {
        map[row.key] = row.value;
      });
      return res.status(200).json(map);
    }

    if (req.method === 'PUT') {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Authentification requise' });
      if (!(await isAdminUser(user))) {
        return res.status(403).json({ error: 'Accès administrateur requis' });
      }
      const body = req.body || {};
      const entries = body.settings && typeof body.settings === 'object'
        ? Object.entries(body.settings)
        : body.key
          ? [[body.key, body.value]]
          : [];
      if (!entries.length) return res.status(400).json({ error: 'Aucun paramètre reçu' });

      const rows = entries.map(([key, value]) => ({
        key: String(key),
        value: value === null || value === undefined ? '' : String(value),
        updated_at: new Date().toISOString(),
      }));

      const { data, error } = await supabase.from('settings').upsert(rows).select();
      if (error) throw error;
      return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Méthode non autorisée' });
  } catch (err) {
    console.error('API settings error:', err);
    return res.status(500).json({ error: err.message || 'Erreur serveur' });
  }
}

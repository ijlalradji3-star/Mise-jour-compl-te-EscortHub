import supabase from './db-client.js';
import { applyCors, getAuthUser, isAdminUser } from './_helpers.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;

  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise' });
    if (!(await isAdminUser(user))) {
      return res.status(403).json({ error: 'Accès administrateur requis' });
    }

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('profiles')
        .select('id,email,full_name,username,role,created_at')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'PUT') {
      const body = req.body || {};
      if (!body.id || !body.role) return res.status(400).json({ error: 'Identifiant ou rôle manquant' });
      if (!['user', 'admin'].includes(String(body.role))) {
        return res.status(400).json({ error: 'Rôle invalide' });
      }
      const { data, error } = await supabase
        .from('profiles')
        .update({ role: String(body.role), updated_at: new Date().toISOString() })
        .eq('id', body.id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Méthode non autorisée' });
  } catch (err) {
    console.error('API users error:', err);
    return res.status(500).json({ error: err.message || 'Erreur serveur' });
  }
}

import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      throw new Error('Server configuration is incomplete.');
    }

    const authorization = request.headers.get('Authorization');
    if (!authorization) {
      return new Response(JSON.stringify({ error: 'Authentication is required.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'The staff session is invalid.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await request.json();
    const companyId = String(body.company_id || '');
    const email = String(body.email || '').trim().toLowerCase();
    const displayName = String(body.display_name || '').trim();
    const role = String(body.role || '');
    if (!companyId || !email || !displayName) {
      return new Response(JSON.stringify({ error: 'Company, email, and staff name are required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (!['admin', 'retention_manager', 'analyst'].includes(role)) {
      return new Response(JSON.stringify({ error: 'The staff role is not valid.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: membership, error: membershipError } = await adminClient
      .from('company_memberships')
      .select('role,status')
      .eq('company_id', companyId)
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();
    if (membershipError) throw membershipError;
    if (!membership || membership.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Only a company administrator can create staff.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
      data: { display_name: displayName },
    });
    if (inviteError) throw inviteError;
    if (!invited.user) throw new Error('The staff account was not created.');

    const { error: insertError } = await adminClient
      .from('company_memberships')
      .insert({
        company_id: companyId,
        user_id: invited.user.id,
        role,
        status: 'active',
        display_name: displayName,
        email,
      });
    if (insertError) {
      await adminClient.auth.admin.deleteUser(invited.user.id);
      throw insertError;
    }

    return new Response(JSON.stringify({
      user_id: invited.user.id,
      company_id: companyId,
      email,
      display_name: displayName,
      role,
      status: 'active',
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Unable to create the staff account.',
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

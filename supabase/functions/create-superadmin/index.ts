import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

serve(async (req) => {
  try {
    const { password } = await req.json();

    // HARDCORE PASSWORD CHECK
    if (password !== "faspirasp33.") {
      return new Response(JSON.stringify({ error: "Password salah, bro!" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    // BUAT USER + CONFIRM LANGSUNG
    const { data: userData, error: createError } = await supabase.auth.admin.createUser({
      email: "superadmin@aspirasi.com",
      password,
      email_confirm: true,
      user_metadata: { full_name: "Super Admin", username: "superadmin" },
    });

    let userId: string;

    if (createError && !createError.message.includes("already registered")) {
      throw createError;
    }

    if (userData?.user) {
      userId = userData.user.id;
    } else {
      const { data: loginData } = await supabase.auth.signInWithPassword({
        email: "superadmin@aspirasi.com",
        password,
      });
      userId = loginData.user!.id;
    }

    // INSERT ROLE DENGAN SERVICE_ROLE → BYPASS RLS
    const { error: roleError } = await supabase
      .from("user_roles")
      .upsert({ user_id: userId, role: "superadmin" }, { onConflict: "user_id,role" });

    if (roleError) throw roleError;

    // BUAT SESSION
    const { data: sessionData } = await supabase.auth.signInWithPassword({
      email: "superadmin@aspirasi.com",
      password,
    });

    return new Response(JSON.stringify({
      success: true,
      session: sessionData.session,
      user: sessionData.user,
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
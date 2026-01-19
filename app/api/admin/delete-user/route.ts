
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
    try {
        const { userId, creatorId } = await req.json()

        if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
            return NextResponse.json({ error: 'Server Missing Service Role Key' }, { status: 500 })
        }

        const supabaseAdmin = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY,
            { auth: { autoRefreshToken: false, persistSession: false } }
        )

        // 1. Verify Requesting User is Super Admin
        const { data: creator } = await supabaseAdmin.from('profiles').select('role').eq('id', creatorId).single()

        if (!creator || creator.role !== 'super_admin') {
            return NextResponse.json({ error: 'Unauthorized. Only Super Admins can delete users.' }, { status: 403 })
        }

        // 2. Delete User from Auth (Cascades to public.profiles if configured, otherwise we might leave an orphan, but typically setup is cascade)
        const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId)

        if (deleteError) throw deleteError

        // Explicitly delete profile to be clean, though usually cascade handles it.
        // Doing it just in case cascade isn't set up.
        await supabaseAdmin.from('profiles').delete().eq('id', userId)

        return NextResponse.json({ success: true })

    } catch (error: any) {
        console.error('Delete User Error:', error)
        return NextResponse.json({ error: error.message }, { status: 400 })
    }
}

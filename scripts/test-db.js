
require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

async function testConnection() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || url.includes('REPLACE_WITH')) {
        console.error('❌ Error: NEXT_PUBLIC_SUPABASE_URL is not set or is still a placeholder.');
        return;
    }

    console.log('Testing connection to:', url);
    const supabase = createClient(url, key);

    const { data, error } = await supabase.auth.getSession();

    if (error) {
        console.error('❌ Connection failed:', error.message);
    } else {
        console.log('✅ Connection successful! Supabase client is initialized.');
        console.log('Session data:', data.session ? 'Active Session' : 'No Active Session (Expected)');
    }
}

testConnection();

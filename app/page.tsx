
'use client'

import dynamic from 'next/dynamic'
import { useStore } from '@/store/useStore'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import Timeline from '@/components/Timeline'
import PerformerEditor from '@/components/PerformerEditor'
import TeamManager from '@/components/TeamManager'
import AdminUserList from '@/components/AdminUserList'
import SuperAdminDashboard from '@/components/SuperAdminDashboard' // Added Import
import LoadModal from '@/components/LoadModal'

const CheerMat = dynamic(() => import('@/components/CheerMat'), {
  ssr: false,
  loading: () => <div className="text-white">Loading Mat...</div>
})



export default function Home() {
  const { currentCount, setCurrentCount, saveKeyframe, addPerformer, routineName, setRoutineName, saveRoutine, loadRoutine, userRole, setUserRole } = useStore()
  const [user, setUser] = useState<any>(null)
  const [showLoadModal, setShowLoadModal] = useState(false)
  const [showTeamManager, setShowTeamManager] = useState(false)
  const [showAdminUserList, setShowAdminUserList] = useState(false)
  const [showSuperAdminDashboard, setShowSuperAdminDashboard] = useState(false) // Added State
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        setUser(session.user)

        // Fetch Role & Club
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, club_id, clubs(name)')
          .eq('id', session.user.id)
          .single()

        if (profile) {
          setUserRole(profile.role as any)
          useStore.getState().setClubInfo(profile.club_id, (profile.clubs as any)?.name || 'Unknown Club')
        } else {
          setUserRole('member')
        }
      } else {
        setUserRole(null)
      }
    }
    getUser()
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    window.location.reload()
  }

  const handleLoad = async (id: string) => {
    await loadRoutine(id)
    setShowLoadModal(false)
  }

  const isTrainer = userRole === 'trainer' || userRole === 'club_leader' || userRole === 'super_admin'
  const isClubLeader = userRole === 'club_leader' || userRole === 'super_admin'
  const isSuperAdmin = userRole === 'super_admin'

  // Handle URL Share Loading
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const routineId = params.get('routine')
    if (routineId) {
      loadRoutine(routineId).then(() => {
        // Optional: clear param or leave it
        console.log('Loaded shared routine:', routineId)
      })
    }
  }, [])

  const handleShare = async () => {
    const url = await useStore.getState().shareRoutine()
    if (url) {
      try {
        await window.navigator.clipboard.writeText(url)
        alert('Public Link Copied to Clipboard!\n\n' + url)
      } catch (err) {
        prompt('Public Link (Copy this):', url)
      }
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-8 bg-slate-900">
      {showLoadModal && <LoadModal onClose={() => setShowLoadModal(false)} onLoad={handleLoad} />}
      {showAdminUserList && <AdminUserList onClose={() => setShowAdminUserList(false)} />}

      <header className="w-full max-w-5xl flex flex-col sm:flex-row justify-between items-center mb-8 bg-slate-800/50 p-4 rounded-xl backdrop-blur-sm border border-slate-700 gap-4">
        <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
          <h1 className="text-2xl font-bold text-blue-500 tracking-wider">ANGEL TRAILS</h1>
          <div className="flex items-center gap-2">
            <input
              value={routineName}
              onChange={(e) => setRoutineName(e.target.value)}
              className="bg-transparent border-b border-slate-600 text-white px-2 py-1 focus:outline-none focus:border-blue-500 font-medium w-32 sm:w-auto"
              placeholder="Routine Name..."
            />
            {isTrainer && useStore.getState().routineId && (
              <button
                onClick={() => useStore.getState().toggleRoutineVisibility(!useStore.getState().isShared)}
                className="p-1 hover:bg-slate-700 rounded transition-colors"
                title={useStore.getState().isShared ? "Visible to Team" : "Private (Trainers Only)"}
              >
                {useStore.getState().isShared ? (
                  <span className="text-green-400 text-xl">👁️</span>
                ) : (
                  <span className="text-slate-500 text-xl grayscale opacity-50">👁️</span>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2 sm:gap-3 items-center flex-wrap justify-center w-full sm:w-auto">
          {/* Super Admin Console */}
          {isSuperAdmin && (
            <button
              onClick={() => setShowSuperAdminDashboard(true)}
              className="px-3 sm:px-4 py-2 bg-gradient-to-r from-red-600 to-purple-600 text-white rounded hover:shadow-lg hover:shadow-purple-500/50 text-sm font-bold flex items-center gap-1 border border-purple-400"
            >
              <span>Super Admin</span>
            </button>
          )}

          {!isSuperAdmin && isTrainer && (
            <button
              onClick={() => setShowAdminUserList(true)}
              className="px-3 sm:px-4 py-2 bg-pink-600 text-white rounded hover:bg-pink-700 text-sm font-bold flex items-center gap-1"
            >
              <span>Users</span>
            </button>
          )}

          {isTrainer && (
            <button
              onClick={() => setShowTeamManager(true)}
              className="px-3 sm:px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 text-sm font-bold flex items-center gap-1"
            >
              <span>Teams</span>
            </button>
          )}
          <button
            onClick={() => setShowLoadModal(true)}
            className="px-3 sm:px-4 py-2 bg-slate-700 text-white rounded hover:bg-slate-600 text-sm font-medium"
          >
            Load
          </button>

          <button
            onClick={saveRoutine}
            className="px-3 sm:px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm font-bold flex items-center gap-2"
          >
            <span>Save</span>
          </button>
          <div className="hidden sm:block h-6 w-px bg-slate-600 mx-2"></div>
          {user ? (
            <div className="flex items-center gap-2 ml-auto sm:ml-0">
              <span className="text-slate-400 text-xs hidden sm:inline">{user.email}</span>
              <button onClick={handleSignOut} className="text-red-400 hover:text-red-300 text-xs font-bold border border-red-900/50 bg-red-900/20 px-2 py-1 rounded">Log Out</button>
            </div>
          ) : (
            <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Login</button>
          )}
        </div>
      </header>

      <div className="flex flex-col gap-6 w-full max-w-5xl">
        {/* Timeline Component */}
        <Timeline />

        {/* Toolbar */}
        <div className="flex justify-end gap-2 mb-2">
          {isTrainer && (
            <button
              onClick={() => {
                const name = prompt('Name/Number?') || 'P'
                const color = '#' + Math.floor(Math.random() * 16777215).toString(16)
                addPerformer({ id: Date.now().toString(), name, color }, { x: 450, y: 300 })
              }}
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 text-sm font-bold shadow-lg"
            >
              + Add Performer
            </button>
          )}
        </div>

        <div className="flex justify-center w-full">
          <CheerMat />
        </div>

        <div className="bg-slate-800 p-4 rounded text-slate-400 text-sm">
          <p>Tip: Drag performers to arrange. Use the Timeline above to create new formation snapshots.</p>
        </div>
      </div>

      <PerformerEditor />
      {showTeamManager && <TeamManager onClose={() => setShowTeamManager(false)} />}
      {showSuperAdminDashboard && <SuperAdminDashboard onClose={() => setShowSuperAdminDashboard(false)} />}
    </main>
  )
}

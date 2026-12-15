import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './SchoolApp'
import SuperAdminApp from './super-admin/SuperAdminApp.final'
import './scolvix-theme.css'

const isSuperAdmin = new URLSearchParams(window.location.search).get('role') === 'super-admin' || window.location.hash === '#super-admin'
const RootApp = isSuperAdmin ? SuperAdminApp : App

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootApp />
  </React.StrictMode>,
)
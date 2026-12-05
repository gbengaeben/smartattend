import './App.css'
import AuthProvider from './context/AuthProvider'
import DataProvider from './context/DataProvider'
import AuthGate from './components/layout/AuthGate'

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <AuthGate />
      </DataProvider>
    </AuthProvider>
  )
}

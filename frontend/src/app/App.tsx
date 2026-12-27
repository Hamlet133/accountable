import { QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { createQueries, keepUpToDate } from '../api/queries'
import { Messages } from '../components/Messages'
import { ContactPage } from '../contacts/ContactPage'
import { Contacts } from '../contacts/Contacts'
import { Dashboard } from '../dashboard/Dashboard'
import { DealPage } from '../deals/DealPage'
import { Deals } from '../deals/Deals'
import { OrganizationPage } from '../organizations/OrganizationPage'
import { Organizations } from '../organizations/Organizations'
import { PipelinePage } from '../pipeline/PipelinePage'
import { PerRecord } from '../record/Record'
import { Shell } from './Shell'

function Broken() {
  return (
    <main>
      <div className="empty" role="alert">
        <h2>This screen ran into a problem</h2>
        <p className="quiet">Your records are safe. Refresh the page to go on.</p>
        <div className="actions"><button type="button" className="btn primary" onClick={() => window.location.reload()}>Refresh</button></div>
      </div>
    </main>
  )
}

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    errorElement: <Broken />,
    children: [
      { path: '/', element: <Dashboard /> },
      { path: '/organizations', element: <Organizations /> },
      { path: '/organizations/:id', element: <PerRecord><OrganizationPage /></PerRecord> },
      { path: '/contacts', element: <Contacts /> },
      { path: '/contacts/:id', element: <PerRecord><ContactPage /></PerRecord> },
      { path: '/deals', element: <Deals /> },
      { path: '/deals/:id', element: <PerRecord><DealPage /></PerRecord> },
      { path: '/pipeline', element: <PipelinePage /> },
    ],
  },
]

const queries = createQueries()
keepUpToDate(queries)
const router = createBrowserRouter(routes)

export function App() {
  return <QueryClientProvider client={queries}><Messages><RouterProvider router={router} /></Messages></QueryClientProvider>
}

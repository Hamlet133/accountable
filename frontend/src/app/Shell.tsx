import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Icon } from '../components/Icon'
import { SampleLine } from './SampleLine'

const SECTIONS = [
  ['Dashboard', '/', 'dashboard'],
  ['Organizations', '/organizations', 'organizations'],
  ['Contacts', '/contacts', 'contacts'],
  ['Deals', '/deals', 'deals'],
  ['Pipeline', '/pipeline', 'pipeline'],
] as const

export function Shell() {
  const { pathname } = useLocation()
  useEffect(() => { void window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="shell">
      <div className="sidebar">
        <div>
          <div className="brandname">Accountable</div>
          <nav aria-label="Sections">
            {SECTIONS.map(([name, to, icon]) => <NavLink key={to} to={to} end={to === '/'}><Icon name={icon} />{name}</NavLink>)}
          </nav>
          <SampleLine />
        </div>
      </div>
      <Outlet />
    </div>
  )
}

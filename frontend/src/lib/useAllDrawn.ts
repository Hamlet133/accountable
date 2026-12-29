import { useDeferredValue } from 'react'

/** For long lists: false the first time they're drawn, and true right after. A list that starts with what can be seen
 *  opens quickly even with a thousand records (Q2), and still ends up whole, so the browser's own find works. */
export const useAllDrawn = () => useDeferredValue(true, false)

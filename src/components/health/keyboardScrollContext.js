import {createContext} from 'react';

// Lets a field ask its screen to scroll it above the keyboard when it gains
// focus, also when the keyboard is already open (moving from one field to the
// next does not open the keyboard again). HealthTrackerLayout provides it;
// outside that layout it does nothing.
export const KeyboardScrollContext = createContext({revealFocused: () => {}});

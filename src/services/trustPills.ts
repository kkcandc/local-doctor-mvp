import { BadgeCheck, CircleDollarSign, House, ReceiptText } from 'lucide-react'
import type { TrustPill } from './sections'

// The green labels at the bottom of every service page's hero, in this order, each with a small white icon.
// The second one follows the visitor's state: Virginia visitors never see "board certified".
export function trustPillsFor(state: 'MD' | 'VA'): TrustPill[] {
  return [
    { label: 'Low, transparent cost', Icon: CircleDollarSign },
    { label: state === 'VA' ? 'Clinicians licensed in Virginia' : 'Board certified clinicians', Icon: BadgeCheck },
    { label: 'No hidden fees', Icon: ReceiptText },
    { label: 'Care from your home', Icon: House },
  ]
}


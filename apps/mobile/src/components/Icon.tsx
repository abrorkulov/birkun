import {
  ArrowUpRight, Heart, Star, Lock, Sparkles, Map, Play, Pause, Timer, Camera, Gift, Trophy, Award, Moon, Globe, LifeBuoy, Minus, List, Flame, Sunrise, Receipt, Navigation, RotateCcw, Eye, Download, QrCode,
  Briefcase, Calendar, Clock, MailOpen, Shirt,
  ArrowLeft, ArrowRight, ArrowUp, BadgePercent, Banknote, Bell, Bookmark, CalendarPlus, Check, ChefHat,
  ChevronDown, ChevronRight, CircleHelp, Coffee, Copy, CreditCard, DoorOpen, EyeOff, FileText, Fingerprint,
  FlaskConical, Hand, Hourglass, Image, Info, Laptop, LayoutGrid, LogOut, Mail, MapPin, MessageCircle, Music,
  Paperclip, Pencil, Phone, Plane, PlaneTakeoff, Plus, Scale, Search, Settings, Share, ShieldCheck,
  SlidersHorizontal, Smartphone, Ticket, TicketCheck, TicketPercent, Trash2, User, Users, Utensils, Wallet,
  Wheat, WifiOff, X, Zap, Send, type LucideIcon,
} from 'lucide-react-native';
import { P } from '@/theme/v3';

/** Icon names exactly as used in the design (`icon-<name>` classes). */
const MAP: Record<string, LucideIcon> = {
  'arrow-left': ArrowLeft, 'arrow-right': ArrowRight, 'arrow-up': ArrowUp, 'badge-percent': BadgePercent,
  banknote: Banknote, bell: Bell, bookmark: Bookmark, 'calendar-plus': CalendarPlus, check: Check,
  'chef-hat': ChefHat, 'chevron-down': ChevronDown, 'chevron-right': ChevronRight, 'circle-help': CircleHelp,
  coffee: Coffee, copy: Copy, 'credit-card': CreditCard, 'door-open': DoorOpen, 'eye-off': EyeOff,
  'file-text': FileText, fingerprint: Fingerprint, 'flask-conical': FlaskConical, hand: Hand,
  hourglass: Hourglass, image: Image, info: Info, laptop: Laptop, 'layout-grid': LayoutGrid, 'log-out': LogOut, mail: Mail,
  'map-pin': MapPin, 'message-circle': MessageCircle, music: Music, paperclip: Paperclip, pencil: Pencil,
  phone: Phone, plane: Plane, 'plane-takeoff': PlaneTakeoff, plus: Plus, scale: Scale, search: Search,
  settings: Settings, share: Share, 'shield-check': ShieldCheck, 'sliders-horizontal': SlidersHorizontal,
  smartphone: Smartphone, ticket: Ticket, 'ticket-check': TicketCheck, 'ticket-percent': TicketPercent,
  'trash-2': Trash2, user: User, users: Users, utensils: Utensils, wallet: Wallet, wheat: Wheat, x: X, zap: Zap,
  send: Send, 'wifi-off': WifiOff,
  briefcase: Briefcase, calendar: Calendar, clock: Clock, 'mail-open': MailOpen, shirt: Shirt,
  'arrow-up-right': ArrowUpRight, 'heart': Heart, 'star': Star, 'lock': Lock, 'sparkles': Sparkles, 'map': Map, 'play': Play, 'pause': Pause, 'timer': Timer, 'camera': Camera, 'gift': Gift, 'trophy': Trophy, 'award': Award, 'moon': Moon, 'globe': Globe, 'life-buoy': LifeBuoy, 'minus': Minus, 'list': List, 'flame': Flame, 'sunrise': Sunrise, 'receipt': Receipt, 'navigation': Navigation, 'rotate-ccw': RotateCcw, 'eye': Eye, 'download': Download, 'qr-code': QrCode,
};

export type IconName = keyof typeof MAP | (string & {});

export function Icon({ name, size = 18, color = P.ink, strokeWidth = 1.75, fill = 'none' }: {
  name: IconName; size?: number; color?: string; strokeWidth?: number; fill?: string;
}) {
  const Cmp = MAP[name] ?? Info;
  return <Cmp size={size} color={color} strokeWidth={strokeWidth} fill={fill} />;
}

<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  Home, LayoutGrid, Package, ShoppingCart, ShoppingBag,
  Users, LineChart, BarChart2, Wallet, Shield,
  MessageCircle, Sparkles, Globe, Truck, Settings,
  HelpCircle, Bell, Search, Calendar, Plus,
  ExternalLink, ChevronDown, ChevronRight, ChevronUp,
  ArrowUp, ArrowDown, ArrowLeft, DollarSign, Send, FileText,
  Clock, Bot, Pencil, Trash2, Upload, Star,
  Filter, Download, Eye, Check, X, Menu, Gift,
  Flame, Crown, Megaphone, Server, Tag, Layers,
  Heart, Map, Receipt, Zap, BarChart3, Image, Smile, Mail, Copy, RefreshCw, AlertTriangle,
} from 'lucide-vue-next'

const iconMap: Record<string, Component> = {
  home: Home,
  grid: LayoutGrid,
  box: Package,
  cart: ShoppingCart,
  bag: ShoppingBag,
  users: Users,
  chart: LineChart,
  chartBar: BarChart2,
  wallet: Wallet,
  shield: Shield,
  whatsapp: MessageCircle,
  sparkles: Sparkles,
  globe: Globe,
  truck: Truck,
  settings: Settings,
  help: HelpCircle,
  bell: Bell,
  search: Search,
  calendar: Calendar,
  plus: Plus,
  external: ExternalLink,
  chevDown: ChevronDown,
  chevR: ChevronRight,
  up: ChevronUp,
  down: ChevronDown,
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  'arrow-left': ArrowLeft,
  image: Image,
  smile: Smile,
  mail: Mail,
  dollar: DollarSign,
  send: Send,
  receipt: Receipt,
  clock: Clock,
  robot: Bot,
  edit: Pencil,
  trash: Trash2,
  upload: Upload,
  star: Star,
  filter: Filter,
  download: Download,
  pkg: Package,
  eye: Eye,
  check: Check,
  x: X,
  menu: Menu,
  gift: Gift,
  flame: Flame,
  crown: Crown,
  megaphone: Megaphone,
  server: Server,
  tag: Tag,
  layers: Layers,
  heart: Heart,
  map: Map,
  zap: Zap,
  chartBar3: BarChart3,
  copy: Copy,
  refresh: RefreshCw,
  alert: AlertTriangle,
}

const props = defineProps<{
  name: string
  size?: number
  strokeWidth?: number
}>()

const IconComponent = computed<Component>(() => iconMap[props.name] ?? Package)
</script>

<template>
  <component :is="IconComponent" :size="size ?? 18" :stroke-width="strokeWidth ?? 1.85" />
</template>

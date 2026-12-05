import { DEFAULT_BUTTON_COLOR, DEFAULT_FONT_COLOR } from '@/components/configs/options'

export interface UiEditorConfig {
  isIdleScreen: boolean
  journey: string
  module: string
  prefixUrl: string
  buttonColor: string
  fontColor: string
}

export interface PhysicalConfig {
  machineType: 'TCN22' | 'TCN49'
  targetTemperature: number
  ledLightEnabled: boolean
  dropSensorEnabled: boolean
}

export interface PaymentConfig {
  qris: boolean
  cash: boolean
  card: boolean
  timeoutSeconds: number
  digitalReceipt: boolean
}

export const DEFAULT_UI_CONFIG: UiEditorConfig = {
  isIdleScreen: false,
  journey: 'SinglePurchase',
  module: 'showcase',
  prefixUrl: 'smartven',
  buttonColor: DEFAULT_BUTTON_COLOR,
  fontColor: DEFAULT_FONT_COLOR,
}

export const DEFAULT_PHYSICAL_CONFIG: PhysicalConfig = {
  machineType: 'TCN22',
  targetTemperature: 19,
  ledLightEnabled: true,
  dropSensorEnabled: true,
}

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  qris: true,
  cash: true,
  card: true,
  timeoutSeconds: 120,
  digitalReceipt: true,
}

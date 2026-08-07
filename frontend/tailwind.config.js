/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
  	extend: {
  		colors: {
  			primary: '#2f6fed',
  			'primary-foreground': '#ffffff',
  			'on-primary': '#ffffff',
  			'primary-container': 'var(--app-primary-container)',
  			'on-primary-container': 'var(--app-on-primary-container)',
  			secondary: '#0d9488',
  			'secondary-foreground': '#ffffff',
  			'on-secondary': '#ffffff',
  			'secondary-container': '#cdf5f0',
  			'on-secondary-container': '#0f5044',
  			background: 'var(--app-background)',
  			'on-background': 'var(--app-on-background)',
  			surface: 'var(--app-surface)',
  			'surface-bright': 'var(--app-surface-bright)',
  			'surface-dim': 'var(--app-surface-dim)',
  			'surface-variant': 'var(--app-surface-variant)',
  			'surface-container': 'var(--app-surface-container)',
  			'surface-container-low': 'var(--app-surface-container-low)',
  			'surface-container-high': 'var(--app-surface-container-high)',
  			'surface-container-highest': 'var(--app-surface-container-highest)',
  			'surface-container-lowest': 'var(--app-surface-container-lowest)',
  			outline: 'var(--app-outline)',
  			'outline-variant': 'var(--app-outline-variant)',
  			'on-surface': 'var(--app-on-surface)',
  			'on-surface-variant': 'var(--app-on-surface-variant)',
  			error: '#dc2626',
  			'on-error': '#ffffff',
  			'error-container': '#fef2f2',
  			'on-error-container': '#7f1d1d',
  			foreground: 'var(--foreground)',
  			card: {
  				DEFAULT: 'var(--card)',
  				foreground: 'var(--card-foreground)'
  			},
  			popover: {
  				DEFAULT: 'var(--popover)',
  				foreground: 'var(--popover-foreground)'
  			},
  			muted: {
  				DEFAULT: 'var(--muted)',
  				foreground: 'var(--muted-foreground)'
  			},
  			accent: {
  				DEFAULT: 'var(--accent)',
  				foreground: 'var(--accent-foreground)'
  			},
  			destructive: {
  				DEFAULT: 'var(--destructive)',
  				foreground: 'var(--destructive-foreground)'
  			},
  			border: 'var(--border)',
  			input: 'var(--input)',
  			ring: 'var(--ring)',
  			chart: {
  				'1': 'var(--chart-1)',
  				'2': 'var(--chart-2)',
  				'3': 'var(--chart-3)',
  				'4': 'var(--chart-4)',
  				'5': 'var(--chart-5)'
  			},
  			sidebar: {
  				DEFAULT: 'var(--sidebar)',
  				foreground: 'var(--sidebar-foreground)',
  				primary: 'var(--sidebar-primary)',
  				'primary-foreground': 'var(--sidebar-primary-foreground)',
  				accent: 'var(--sidebar-accent)',
  				'accent-foreground': 'var(--sidebar-accent-foreground)',
  				border: 'var(--sidebar-border)',
  				ring: 'var(--sidebar-ring)'
  			}
  		},
  		borderRadius: {
  			DEFAULT: '0.25rem',
  			sm: 'calc(var(--radius) - 4px)',
  			lg: 'var(--radius)',
  			xl: '0.875rem',
  			'2xl': '0.875rem',
  			full: '9999px',
  			md: 'calc(var(--radius) - 2px)'
  		},
  		spacing: {
  			md: '16px',
  			gutter: '32px',
  			lg: '24px',
  			xs: '4px',
  			xl: '48px',
  			sm: '8px',
  			unit: '4px'
  		},
  		fontFamily: {
  			sans: [
  				'Be Vietnam Pro',
  				'IBM Plex Sans',
  				'Inter',
  				'system-ui',
  				'sans-serif'
  			]
  		},
  		fontSize: {
  			'title-sm': [
  				'16px',
  				{
  					lineHeight: '1.5',
  					fontWeight: '600'
  				}
  			],
  			'headline-lg': [
  				'26px',
  				{
  					lineHeight: '1.25',
  					letterSpacing: '-0.02em',
  					fontWeight: '700'
  				}
  			],
  			'headline-md': [
  				'20px',
  				{
  					lineHeight: '1.4',
  					letterSpacing: '-0.01em',
  					fontWeight: '600'
  				}
  			],
  			'headline-sm': [
  				'17px',
  				{
  					lineHeight: '1.4',
  					letterSpacing: '-0.01em',
  					fontWeight: '600'
  				}
  			],
  			'body-md': [
  				'15px',
  				{
  					lineHeight: '1.6',
  					fontWeight: '400'
  				}
  			],
  			'body-sm': [
  				'13px',
  				{
  					lineHeight: '1.5',
  					fontWeight: '400'
  				}
  			],
  			'label-caps': [
  				'11px',
  				{
  					lineHeight: '1',
  					letterSpacing: '0.05em',
  					fontWeight: '600'
  				}
  			],
  			'data-mono': [
  				'14px',
  				{
  					lineHeight: '1.4',
  					fontWeight: '500'
  				}
  			],
  			'display-lg': [
  				'28px',
  				{
  					lineHeight: '1.2',
  					letterSpacing: '-0.02em',
  					fontWeight: '700'
  				}
  			]
  		},
  		maxWidth: {
  			'container-max': '1320px'
  		},
  		boxShadow: {
  			card: '0 1px 2px rgba(20,40,80,.04), 0 6px 20px rgba(20,40,80,.05)'
  		}
  	}
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/container-queries'),
      require("tailwindcss-animate")
],
}

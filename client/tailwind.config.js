/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
  	container: {
  		center: true,
  		padding: '2rem',
  		screens: {
  			'2xl': '1400px'
  		}
  	},
    extend: {
      fontFamily: {
        sans: ['"Geist Variable"', '"Geist Fallback"', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['"Barlow Condensed"', '"Arial Narrow"', '"Roboto Condensed"', 'ui-sans-serif', 'sans-serif']
      },
      // named steps of the sizes already in use; *-lg are the md: steps of the display sizes
      fontSize: {
        overline: ['11px', { lineHeight: '16px', letterSpacing: '0.06em', fontWeight: '600' }],
        label: ['12px', { lineHeight: '16px', fontWeight: '500' }],
        caption: ['12px', { lineHeight: '16px' }],
        'body-sm': ['13px', { lineHeight: '18px' }],
        body: ['14px', { lineHeight: '20px' }],
        'body-lg': ['16px', { lineHeight: '24px' }],
        title: ['16px', { lineHeight: '22px', fontWeight: '600' }],
        heading: ['20px', { lineHeight: '26px', letterSpacing: '-0.01em', fontWeight: '500' }],
        'heading-lg': ['24px', { lineHeight: '30px', letterSpacing: '-0.015em', fontWeight: '500' }],
        stat: ['18px', { lineHeight: '24px', fontWeight: '500' }],
        page: ['28px', { lineHeight: '34px', letterSpacing: '-0.02em', fontWeight: '500' }],
        'page-lg': ['36px', { lineHeight: '42px', letterSpacing: '-0.02em', fontWeight: '500' }],
        display: ['32px', { lineHeight: '1.05', fontWeight: '700' }],
        'display-lg': ['48px', { lineHeight: '1.05', fontWeight: '700' }],
        score: ['28px', { lineHeight: '1', fontWeight: '700' }],
        'score-lg': ['36px', { lineHeight: '1', fontWeight: '700' }],
        hero: ['56px', { lineHeight: '1', fontWeight: '800' }],
        // landing page only: fluid poster sizes (chapter headings, the hero, the closing wordmark)
        chapter: ['clamp(44px, 6vw, 96px)', { lineHeight: '0.92', letterSpacing: '-0.01em' }],
        poster: ['clamp(56px, 8vw, 128px)', { lineHeight: '0.88', letterSpacing: '-0.015em' }],
        wordmark: ['clamp(72px, 21vw, 340px)', { lineHeight: '0.8', letterSpacing: '-0.02em' }]
      },
  		colors: {
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))',
  				soft: 'hsl(var(--destructive-soft))',
  				muted: 'hsl(var(--destructive-muted))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			'card-elevated': 'hsl(var(--card-elevated))',
  			'row-hover': 'hsl(var(--row-hover))',
  			'subtle-foreground': 'hsl(var(--subtle-foreground))',
  			'faint-foreground': 'hsl(var(--faint-foreground))',
  			'team-dot-border': 'hsl(var(--team-dot-border))',
  			'star-off': 'hsl(var(--star-off))',
  			avatar: {
  				'1': 'hsl(var(--avatar-1))',
  				'2': 'hsl(var(--avatar-2))',
  				'3': 'hsl(var(--avatar-3))',
  				'4': 'hsl(var(--avatar-4))',
  				'5': 'hsl(var(--avatar-5))',
  				'6': 'hsl(var(--avatar-6))',
  				fallback: 'hsl(var(--avatar-fallback))'
  			},
  			gold: {
  				DEFAULT: 'hsl(var(--gold))',
  				muted: 'hsl(var(--gold-muted))',
  				foreground: 'hsl(var(--gold-foreground))'
  			},
  			silver: 'hsl(var(--silver))',
  			bronze: 'hsl(var(--bronze))',
  			brand: {
  				DEFAULT: 'hsl(var(--brand))',
  				foreground: 'hsl(var(--brand-foreground))',
  				hover: 'hsl(var(--brand-hover))',
  				text: 'hsl(var(--brand-text))',
  				muted: 'hsl(var(--brand-muted))'
  			},
  			highlight: {
  				DEFAULT: 'hsl(var(--highlight))',
  				foreground: 'hsl(var(--highlight-foreground))',
  				text: 'hsl(var(--highlight-text))',
  				muted: 'hsl(var(--highlight-muted))'
  			},
  			overlay: 'hsl(var(--overlay))',
  			night: {
  				DEFAULT: 'hsl(var(--night))',
  				foreground: 'hsl(var(--night-foreground))',
  				muted: 'hsl(var(--night-muted))'
  			},
  			paper: 'hsl(var(--paper))',
  			success: {
  				DEFAULT: 'hsl(var(--success))',
  				strong: 'hsl(var(--success-strong))',
  				soft: 'hsl(var(--success-soft))',
  				muted: 'hsl(var(--success-muted))',
  				border: 'hsl(var(--success-border))'
  			},
  			warning: 'hsl(var(--warning))',
  			info: {
  				DEFAULT: 'hsl(var(--info))',
  				muted: 'hsl(var(--info-muted))'
  			},
  			status: {
  				scheduled: {
  					DEFAULT: 'hsl(var(--status-scheduled))',
  					foreground: 'hsl(var(--status-scheduled-foreground))',
  					dot: 'hsl(var(--status-scheduled-dot))'
  				},
  				live: {
  					DEFAULT: 'hsl(var(--status-live))',
  					foreground: 'hsl(var(--status-live-foreground))',
  					dot: 'hsl(var(--status-live-dot))'
  				}
  			},
  			live: {
  				foreground: 'hsl(var(--live-foreground))',
  				border: 'hsl(var(--live-border))'
  			},
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        frame: 'var(--r-frame)',
        card: 'var(--r-card)',
        inset: 'var(--r-inset)',
        control: 'var(--r-control)',
        tile: 'var(--r-inset)',
        hero: '24px'
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        frame: 'var(--shadow-frame)',
        menu: 'var(--shadow-menu)',
        panel: '0 20px 50px rgb(0 0 0 / 0.55)',
        dialog: 'var(--shadow-dialog)',
        fab: 'var(--shadow-fab)'
      },
      transitionDuration: {
        pop: 'var(--duration-pop)',
        tap: 'var(--duration-tap)',
        row: '120ms'
      },
      transitionTimingFunction: {
        glass: 'var(--ease-glass)'
      },
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out'
  		}
    }
  },
  plugins: [require("tailwindcss-animate")],
}

import { JSDOM } from 'jsdom'

export interface PitchData {
  name?: string
  tagline?: string
  pitch_content?: any
  audience_data?: any
  design_data?: any
  landing_data?: any
}

export class PDFTool {
  /**
   * Generate HTML for PDF from pitch data
   */
  generateHTML(pitchData: PitchData, language: 'en' | 'ur' = 'en'): string {
    const dom = new JSDOM()
    const document = dom.window.document

    // Helper to get bilingual content
    const getContent = (obj: any, key: string): string => {
      if (!obj || !obj[key]) return ''
      if (typeof obj[key] === 'object' && obj[key][language]) {
        return obj[key][language]
      }
      if (typeof obj[key] === 'string') {
        return obj[key]
      }
      return ''
    }

    const html = document.createElement('html')
    const head = document.createElement('head')
    const meta = document.createElement('meta')
    meta.setAttribute('charset', 'UTF-8')
    head.appendChild(meta)
    
    const title = document.createElement('title')
    title.textContent = getContent(pitchData, 'name') || 'Startup Pitch'
    head.appendChild(title)

    const style = document.createElement('style')
    style.textContent = `
      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
        line-height: 1.6;
        color: #333;
        padding: 40px;
        max-width: 800px;
        margin: 0 auto;
      }
      h1 {
        font-size: 2.5em;
        margin-bottom: 10px;
        color: #1a1a1a;
      }
      h2 {
        font-size: 1.8em;
        margin-top: 40px;
        margin-bottom: 20px;
        color: #2a2a2a;
        border-bottom: 2px solid #e0e0e0;
        padding-bottom: 10px;
      }
      h3 {
        font-size: 1.3em;
        margin-top: 30px;
        margin-bottom: 15px;
        color: #3a3a3a;
      }
      p {
        margin-bottom: 15px;
        font-size: 1.1em;
      }
      .tagline {
        font-size: 1.3em;
        color: #666;
        font-style: italic;
        margin-bottom: 40px;
      }
      .section {
        margin-bottom: 40px;
      }
      .highlight {
        background-color: #f0f0f0;
        padding: 20px;
        border-radius: 8px;
        margin: 20px 0;
      }
      ul, ol {
        margin-left: 30px;
        margin-bottom: 20px;
      }
      li {
        margin-bottom: 10px;
      }
      .footer {
        margin-top: 60px;
        padding-top: 20px;
        border-top: 1px solid #e0e0e0;
        font-size: 0.9em;
        color: #666;
        text-align: center;
      }
    `
    head.appendChild(style)
    html.appendChild(head)

    const body = document.createElement('body')
    
    // Header
    const header = document.createElement('div')
    const titleEl = document.createElement('h1')
    titleEl.textContent = getContent(pitchData, 'name') || 'Startup Pitch'
    header.appendChild(titleEl)
    
    if (getContent(pitchData, 'tagline')) {
      const taglineEl = document.createElement('p')
      taglineEl.className = 'tagline'
      taglineEl.textContent = getContent(pitchData, 'tagline')
      header.appendChild(taglineEl)
    }
    
    body.appendChild(header)

    // Pitch Content
    if (pitchData.pitch_content) {
      const section = document.createElement('div')
      section.className = 'section'
      const h2 = document.createElement('h2')
      h2.textContent = language === 'en' ? 'Elevator Pitch' : 'Elevator Pitch'
      section.appendChild(h2)
      
      const content = document.createElement('div')
      const pitchText = getContent(pitchData.pitch_content, 'content') || 
                       getContent(pitchData.pitch_content, 'text') ||
                       JSON.stringify(pitchData.pitch_content)
      content.innerHTML = pitchText.split('\n').map((p: string) => `<p>${p}</p>`).join('')
      section.appendChild(content)
      body.appendChild(section)
    }

    // Audience
    if (pitchData.audience_data) {
      const section = document.createElement('div')
      section.className = 'section'
      const h2 = document.createElement('h2')
      h2.textContent = language === 'en' ? 'Target Audience' : 'Target Audience'
      section.appendChild(h2)
      
      const content = document.createElement('div')
      const audienceText = getContent(pitchData.audience_data, 'description') ||
                          JSON.stringify(pitchData.audience_data, null, 2)
      content.innerHTML = audienceText.split('\n').map((p: string) => `<p>${p}</p>`).join('')
      section.appendChild(content)
      body.appendChild(section)
    }

    // Design
    if (pitchData.design_data) {
      const section = document.createElement('div')
      section.className = 'section'
      const h2 = document.createElement('h2')
      h2.textContent = language === 'en' ? 'Design Direction' : 'Design Direction'
      section.appendChild(h2)
      
      const content = document.createElement('div')
      const designText = getContent(pitchData.design_data, 'description') ||
                        JSON.stringify(pitchData.design_data, null, 2)
      content.innerHTML = designText.split('\n').map((p: string) => `<p>${p}</p>`).join('')
      section.appendChild(content)
      body.appendChild(section)
    }

    // Landing Page
    if (pitchData.landing_data) {
      const section = document.createElement('div')
      section.className = 'section'
      const h2 = document.createElement('h2')
      h2.textContent = language === 'en' ? 'Landing Page' : 'Landing Page'
      section.appendChild(h2)
      
      const content = document.createElement('div')
      const landingText = getContent(pitchData.landing_data, 'content') ||
                         getContent(pitchData.landing_data, 'description') ||
                         JSON.stringify(pitchData.landing_data, null, 2)
      content.innerHTML = landingText.split('\n').map((p: string) => `<p>${p}</p>`).join('')
      section.appendChild(content)
      body.appendChild(section)
    }

    // Footer
    const footer = document.createElement('div')
    footer.className = 'footer'
    footer.textContent = language === 'en' 
      ? 'Generated by PitchCraft - AI Startup Partner | This content is AI-generated and for idea assistance only.'
      : 'PitchCraft - AI Startup Partner se generate kiya gaya | Ye content AI se generate hua hai aur sirf idea ki madad ke liye hai.'
    body.appendChild(footer)

    html.appendChild(body)

    return `<!DOCTYPE html>${dom.serialize()}`
  }

  /**
   * For actual PDF generation, you would use a service like Puppeteer or a PDF API
   * This is a placeholder that returns HTML that can be converted to PDF
   */
  async generatePDF(pitchData: PitchData, language: 'en' | 'ur' = 'en'): Promise<Buffer> {
    const html = this.generateHTML(pitchData, language)
    
    // In a real implementation, you would:
    // 1. Use Puppeteer to render HTML to PDF
    // 2. Or use a service like pdfmake, html-pdf-node, etc.
    // 3. Or send HTML to an external PDF generation service
    
    // For now, we'll return the HTML as a buffer
    // The actual PDF generation should be done client-side or via a serverless function
    throw new Error('PDF generation requires a PDF library. Please use a service like Puppeteer or html-pdf-node in production.')
  }
}


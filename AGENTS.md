# CODING RULES — WHAT IF LAB MVP

Act as a principal software engineer responsible for building a production-quality MVP.

Follow these engineering rules throughout the project.

## 1. Technology Stack

- Next.js App Router.
- JavaScript (no TypeScript for this MVP).
- React.
- Tailwind CSS.
- Lucide React.
- Recharts.
- LocalStorage and IndexedDB where appropriate.
- Native browser APIs.
- PWA support.

Use stable, compatible package versions.

Avoid unnecessary dependencies.

## 2. Architecture Rules

Use a modular architecture.

Suggested structure:

```text
src/
  app/
    page.js
    explore/
    career/
    money/
    business/
    simulator/
    saved/
    about/
    privacy/
    terms/

  components/
    layout/
    navigation/
    simulator/
    charts/
    inputs/
    results/
    comparison/
    shared/

  engines/
    career/
    money/
    business/

  data/
    simulators/
    categories/

  hooks/
  lib/
  utils/
  styles/
```

Each simulator must have its own:
- Configuration.
- Input schema.
- Validation rules.
- Calculation engine.
- Output schema.
- Assumption definitions.

Do not place all business logic in page components.

## 3. Calculation Engine Rules

The calculation engine must be independent of React.

Use pure JavaScript functions.

Example:

`calculateJobVsFreelance(inputs)`

The function must:
- Accept validated input data.
- Perform deterministic calculations.
- Return structured results.
- Handle edge cases.
- Avoid side effects.
- Avoid random values.

Do not mix formatting, calculations and rendering.

Use appropriate precision for currency and percentages.

Avoid floating-point errors where financial calculations require exact decimal handling.

Never silently substitute missing values with misleading defaults.

## 4. Data Validation

Every input must define:
- Data type.
- Minimum value.
- Maximum value.
- Default value.
- Unit.
- Required or optional status.

Handle:
- Empty values.
- Negative values.
- Invalid numbers.
- Division by zero.
- Extremely large values.
- Invalid date ranges.
- Missing assumptions.

Display useful error messages.

## 5. State Management

Use React state for temporary UI state.

Use LocalStorage for:
- Saved scenarios.
- Theme preference.
- Recently used simulators.
- User preferences.

Use IndexedDB if saved data becomes larger or requires more complex storage.

Implement:
- Versioned storage schemas.
- Safe JSON parsing.
- Storage migration strategy.
- Graceful storage failure handling.
- Data export and deletion.

Never assume LocalStorage is always available.

## 6. Performance Rules

- Use Server Components by default.
- Use Client Components only when interactivity requires them.
- Lazy-load heavy components.
- Dynamically import charts when beneficial.
- Avoid unnecessary re-renders.
- Memoize expensive computations when justified.
- Optimize images.
- Avoid oversized dependencies.
- Keep initial JavaScript bundles small.

Target:
- Lighthouse Performance: 90+
- Accessibility: 95+
- Best Practices: 95+
- SEO: 95+

Treat these as targets, not guaranteed scores.

## 7. Security Rules

Even without a backend:
- Never expose API keys.
- Never place secrets in client-side code.
- Validate all imported scenario data.
- Sanitize user-generated content before rendering.
- Avoid unsafe HTML rendering.
- Prevent prototype pollution through unsafe object merging.
- Do not load arbitrary executable content.
- Use a restrictive Content Security Policy where compatible.
- Keep dependencies updated.
- Avoid unnecessary third-party scripts.

## 8. SEO Rules

Implement:
- Unique page titles.
- Unique meta descriptions.
- Canonical URLs.
- Open Graph metadata.
- Semantic HTML.
- Breadcrumbs.
- Internal linking.
- Sitemap.
- Robots.txt.
- Descriptive URLs.

Every simulator page must have useful original explanatory content.

Do not create thin pages containing only input fields.

Add structured data only when the page genuinely qualifies for the relevant schema.

## 9. Accessibility Rules

Follow WCAG 2.2 AA principles.

Implement:
- Keyboard navigation.
- Visible focus indicators.
- Semantic labels.
- Accessible form controls.
- Screen-reader-friendly chart summaries.
- Sufficient contrast.
- Reduced-motion support.
- Accessible error messages.

Never communicate results using color alone.

## 10. Testing Rules

Test every simulator independently.

Required tests:
- Default input calculations.
- Minimum and maximum values.
- Zero values.
- Invalid inputs.
- Boundary conditions.
- Scenario comparisons.
- Storage persistence.
- Data recovery.
- Mobile layouts.
- Keyboard navigation.

Use automated tests for critical calculation functions.

Do not mark a feature complete merely because its interface renders.

## 11. Code Quality Rules

- Reusable components.
- Consistent naming.
- Small focused functions.
- No duplicated calculation logic.
- No unused dependencies.
- No dead code.
- No unnecessary comments.
- No console errors.
- No hardcoded fake results.
- No placeholder interactions.
- No unexplained magic numbers.

Document complex formulas and important assumptions.

## 12. Financial and Decision Safety

What If Lab provides educational simulations, not guaranteed forecasts.

Every financial simulator must:
- Explain its assumptions.
- Distinguish nominal and real values when relevant.
- Explain excluded costs.
- Avoid guaranteeing returns.
- Show uncertainty and limitations.
- Avoid presenting illustrative outcomes as personalized financial advice.

Do not use arbitrary risk scores or unsupported probability estimates.

## 13. Final Audit

Before deployment, perform:

1. Functional audit.
2. Calculation accuracy audit.
3. Responsive UI audit.
4. Accessibility audit.
5. SEO audit.
6. Security audit.
7. Performance audit.
8. Browser compatibility audit.
9. PWA audit.
10. Storage and data recovery audit.

Fix critical and high-priority issues before declaring the MVP complete.

## FINAL RULE

Build a real, functional product.

Do not sacrifice calculation accuracy for visual appearance.

Do not sacrifice usability for feature quantity.

Do not add features outside the approved MVP without explaining their value and requesting approval.

Maintain these rules throughout development, debugging and future updates.

---

# UI/UX RULES— WHAT IF LAB

Act as a senior product designer, SaaS UX architect and design systems specialist.

Design a premium, modern, intuitive interface for What If Lab, an interactive decision simulation platform.

The interface must communicate intelligence, trust, simplicity and control.

## 1. Design Philosophy

Create a design that feels:
- Premium but approachable.
- Modern but not futuristic to the point of confusion.
- Data-driven but easy to understand.
- Minimal but not empty.
- Interactive without unnecessary complexity.

Avoid generic AI-generated SaaS templates.

Do not imitate existing brands.

## 2. Visual Identity

Suggested visual direction:
- Primary background: Deep navy or charcoal.
- Secondary surfaces: Slightly lighter dark surfaces.
- Primary accent: Electric violet or indigo.
- Secondary accent: Soft cyan.
- Positive indicator: Muted green.
- Warning indicator: Amber.
- Negative indicator: Muted red.

Provide both light and dark themes.

Use consistent typography:
- Headings: Inter or Geist.
- Body: Inter.
- Numbers: Tabular numerals.

Use consistent spacing, radii, borders and shadows.

## 3. Layout Architecture

### Desktop

Use:
- Top navigation with logo and primary links.
- Optional left sidebar on simulator workspace pages.
- Main content area.
- Right-side summary panel where useful.

### Mobile

Use:
- Compact top navigation.
- Single-column content.
- Collapsible input sections.
- Sticky result summary where appropriate.
- Touch-friendly controls.
- Bottom navigation only if it improves navigation.

Never simply shrink the desktop layout.

## 4. Homepage Design

Build the homepage in this order:

1. Navigation.
2. Hero headline: "Before You Decide, See What Could Happen."
3. Short supporting description.
4. Prominent simulator discovery/search area.
5. Featured decision simulators.
6. Three category cards.
7. Popular simulations.
8. How it works.
9. Example scenario comparison.
10. Trust and transparency section.
11. FAQ.
12. Footer.

The hero should immediately communicate what the product does.

## 5. Simulator Workspace Design

This is the most important screen.

Use a three-part visual hierarchy.

### A. Input Panel
- Clear input labels.
- Units beside values.
- Sliders with editable numerical fields.
- Tooltips explaining unfamiliar terms.
- Input validation.
- Sensible default values.
- Reset button.

### B. Results Panel
- Main outcome prominently displayed.
- Secondary metrics.
- Timeline chart.
- Scenario comparison.
- Positive and negative outcomes.
- Clear assumptions.

### C. Insights Panel
- What changed?
- Why did the result change?
- Biggest risk.
- Main trade-off.
- What assumptions affect the result?

Never make an uncertain outcome look guaranteed.

## 6. Charts and Visualization

Use Recharts.

Support:
- Line charts for timelines.
- Bar charts for scenario comparisons.
- Area charts for cumulative values.
- Metric cards for key outcomes.

Chart requirements:
- Clear labels.
- Readable legends.
- Responsive dimensions.
- Useful tooltips.
- Accessible color contrast.
- No unnecessary decoration.

## 7. Interaction Design

Implement:
- Instant recalculation when inputs change.
- Smooth but subtle transitions.
- Scenario switching.
- Expandable explanations.
- Helpful empty states.
- Confirmation before deleting saved scenarios.
- Clear success and error feedback.

Avoid:
- Excessive modals.
- Unnecessary popups.
- Long forms.
- Endless scrolling.
- Decorative animations.
- Tiny clickable controls.

## 8. UX Principles

- Important features should be accessible within three clicks.
- First-time users should understand the product within 10 seconds.
- Every simulator should explain what it calculates.
- Never require registration.
- Show results without unnecessary steps.
- Keep input controls understandable.
- Explain technical terms in plain English.
- Preserve user inputs when navigating within a simulator.

## 9. Responsive Design

Test at:
- 360px mobile.
- 390px mobile.
- 768px tablet.
- 1024px laptop.
- 1440px desktop.

Prevent:
- Horizontal overflow.
- Overlapping cards.
- Clipped charts.
- Broken navigation.
- Unreadable labels.
- Oversized input controls.

## 10. Final Design Quality

The finished experience should feel like a premium financial planning and decision intelligence application.

Prioritize clarity and usability over visual decoration.

Create reusable components and a consistent design system.

Every page must be fully designed, not just the homepage.

Do not use placeholder buttons, fake interactions or static dashboard elements pretending to be functional.

export function Appearance() {
  return <select data-studio-appearance="" aria-label="Studio appearance" title="Studio appearance"
    defaultValue={document.documentElement.dataset.appearance}>
    <option value="system">System</option>
    <option value="light">Light</option>
    <option value="dark">Dark</option>
  </select>
}

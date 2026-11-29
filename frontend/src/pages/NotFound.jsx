import Button from '../components/common/Button.jsx';
export default function NotFound() {
  return (
    <div className="container page-body" style={{ textAlign: 'center', padding: '5rem 1rem' }}>
      <h1>Page not found</h1>
      <p style={{ marginInline: 'auto' }}>The page you are looking for does not exist or has moved.</p>
      <Button to="/">Back to home</Button>
    </div>
  );
}

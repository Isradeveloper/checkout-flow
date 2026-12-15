function handler(event) {
  var request = event.request;
  var uri = request.uri;
  if (uri.indexOf('/api/') === 0) {
    request.uri = uri.slice(4); // '/api/products' -> '/products'
  } else if (uri === '/api') {
    request.uri = '/';
  }
  return request;
}

function handler(event) {
  var request = event.request;
  var uri = request.uri;
  if (uri.indexOf('/wompi-api/') === 0) {
    request.uri = uri.slice('/wompi-api'.length); // '/wompi-api/tokens/cards' -> '/tokens/cards'
  } else if (uri === '/wompi-api') {
    request.uri = '/';
  }
  return request;
}

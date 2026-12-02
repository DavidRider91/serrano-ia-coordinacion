#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>

@interface SerranoController : UIViewController <WKNavigationDelegate>
@property(nonatomic,strong) WKWebView *web;
@property(nonatomic,strong) NSURL *home;
@end

@implementation SerranoController
- (void)viewDidLoad {
    [super viewDidLoad];
    self.title = @"Serrano IA";
    self.home = [NSURL URLWithString:@"https://192.0.2.10:12784/"];
    self.navigationItem.rightBarButtonItem = [[UIBarButtonItem alloc] initWithTitle:@"Recargar" style:UIBarButtonItemStylePlain target:self action:@selector(loadHome)];
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    config.websiteDataStore = [WKWebsiteDataStore nonPersistentDataStore];
    self.web = [[WKWebView alloc] initWithFrame:CGRectZero configuration:config];
    self.web.navigationDelegate = self;
    self.web.allowsBackForwardNavigationGestures = NO;
    self.web.translatesAutoresizingMaskIntoConstraints = NO;
    [self.view addSubview:self.web];
    [NSLayoutConstraint activateConstraints:@[
        [self.web.topAnchor constraintEqualToAnchor:self.topLayoutGuide.bottomAnchor],
        [self.web.bottomAnchor constraintEqualToAnchor:self.bottomLayoutGuide.topAnchor],
        [self.web.leadingAnchor constraintEqualToAnchor:self.view.leadingAnchor],
        [self.web.trailingAnchor constraintEqualToAnchor:self.view.trailingAnchor]]];
    [self loadHome];
}
- (void)loadHome {
    [self.web loadRequest:[NSURLRequest requestWithURL:self.home cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:20]];
}
- (BOOL)isLocalURL:(NSURL *)url {
    return [url.scheme.lowercaseString isEqualToString:@"https"] &&
           [url.host isEqualToString:self.home.host] && [url.port isEqual:self.home.port] &&
           url.user == nil && url.password == nil;
}
- (void)showError:(NSString *)message {
    if (self.presentedViewController) return;
    UIAlertController *a = [UIAlertController alertControllerWithTitle:@"Serrano IA" message:message preferredStyle:UIAlertControllerStyleAlert];
    [a addAction:[UIAlertAction actionWithTitle:@"Cerrar" style:UIAlertActionStyleCancel handler:nil]];
    [a addAction:[UIAlertAction actionWithTitle:@"Reintentar" style:UIAlertActionStyleDefault handler:^(UIAlertAction *action) { [self loadHome]; }]];
    [self presentViewController:a animated:YES completion:nil];
}
- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))handler {
    BOOL allowed = action.targetFrame != nil && [self isLocalURL:action.request.URL];
    handler(allowed ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
- (void)webView:(WKWebView *)webView decidePolicyForNavigationResponse:(WKNavigationResponse *)response decisionHandler:(void (^)(WKNavigationResponsePolicy))handler {
    NSHTTPURLResponse *http = [response.response isKindOfClass:[NSHTTPURLResponse class]] ? (NSHTTPURLResponse *)response.response : nil;
    if (response.forMainFrame && http.statusCode >= 400) {
        handler(WKNavigationResponsePolicyCancel);
        if (http.statusCode == 403) [self showError:@"El NiPoGi no autoriza este dispositivo. Comprueba el Wi-Fi y la IP del iPad."];
        else if (http.statusCode == 401) [self showError:@"No se aceptaron las credenciales del acceso local."];
        else [self showError:[NSString stringWithFormat:@"El NiPoGi respondió con HTTP %ld.", (long)http.statusCode]];
    } else {
        handler(WKNavigationResponsePolicyAllow);
    }
}
- (void)webView:(WKWebView *)webView didReceiveAuthenticationChallenge:(NSURLAuthenticationChallenge *)challenge completionHandler:(void (^)(NSURLSessionAuthChallengeDisposition, NSURLCredential *))handler {
    NSURLProtectionSpace *space = challenge.protectionSpace;
    if ([space.authenticationMethod isEqualToString:NSURLAuthenticationMethodServerTrust]) {
        handler(NSURLSessionAuthChallengePerformDefaultHandling, nil);
        return;
    }
    if (space.isProxy || ![space.protocol.lowercaseString isEqualToString:@"https"] ||
        ![space.host isEqualToString:self.home.host] || space.port != self.home.port.integerValue ||
        ![space.authenticationMethod isEqualToString:NSURLAuthenticationMethodHTTPBasic] ||
        ![space.realm isEqualToString:@"Serrano IA iPad"] || challenge.previousFailureCount >= 3 || self.presentedViewController) {
        handler(NSURLSessionAuthChallengeCancelAuthenticationChallenge, nil);
        return;
    }
    UIAlertController *a = [UIAlertController alertControllerWithTitle:@"Acceso local" message:challenge.previousFailureCount ? @"Credenciales incorrectas. Vuelve a intentarlo." : @"Introduce las credenciales del NiPoGi." preferredStyle:UIAlertControllerStyleAlert];
    [a addTextFieldWithConfigurationHandler:^(UITextField *field) {
        field.placeholder = @"Usuario";
        field.autocorrectionType = UITextAutocorrectionTypeNo;
        field.autocapitalizationType = UITextAutocapitalizationTypeNone;
    }];
    [a addTextFieldWithConfigurationHandler:^(UITextField *field) {
        field.placeholder = @"Contraseña";
        field.secureTextEntry = YES;
    }];
    [a addAction:[UIAlertAction actionWithTitle:@"Cancelar" style:UIAlertActionStyleCancel handler:^(UIAlertAction *action) {
        handler(NSURLSessionAuthChallengeCancelAuthenticationChallenge, nil);
    }]];
    __weak UIAlertController *weakAlert = a;
    [a addAction:[UIAlertAction actionWithTitle:@"Entrar" style:UIAlertActionStyleDefault handler:^(UIAlertAction *action) {
        UIAlertController *alert = weakAlert;
        NSString *user = alert.textFields.firstObject.text;
        NSString *password = alert.textFields.lastObject.text;
        alert.textFields.lastObject.text = @"";
        if (user.length && password.length) {
            handler(NSURLSessionAuthChallengeUseCredential, [NSURLCredential credentialWithUser:user password:password persistence:NSURLCredentialPersistenceNone]);
        } else {
            handler(NSURLSessionAuthChallengeCancelAuthenticationChallenge, nil);
        }
    }]];
    [self presentViewController:a animated:YES completion:nil];
}
- (void)handleError:(NSError *)error {
    if ([error.domain isEqualToString:NSURLErrorDomain] &&
        (error.code == NSURLErrorCancelled || error.code == NSURLErrorUserCancelledAuthentication)) return;
    if ([error.domain isEqualToString:NSURLErrorDomain] && error.code <= NSURLErrorSecureConnectionFailed && error.code >= NSURLErrorClientCertificateRequired) {
        [self showError:@"No se pudo verificar el HTTPS. Comprueba la fecha del iPad y el certificado local instalado; no se omite la validación."];
    } else {
        [self showError:@"No se pudo cargar Serrano IA. Comprueba que el iPad está en la red local y el NiPoGi está encendido."];
    }
}
- (void)webView:(WKWebView *)webView didFailProvisionalNavigation:(WKNavigation *)navigation withError:(NSError *)error { [self handleError:error]; }
- (void)webView:(WKWebView *)webView didFailNavigation:(WKNavigation *)navigation withError:(NSError *)error { [self handleError:error]; }
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView { [self showError:@"La vista web se ha cerrado. Pulsa Reintentar para volver a abrirla."]; }
@end

@interface SerranoApp : UIResponder <UIApplicationDelegate>
@property(nonatomic,strong) UIWindow *window;
@end
@implementation SerranoApp
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)options {
    self.window = [[UIWindow alloc] initWithFrame:UIScreen.mainScreen.bounds];
    self.window.rootViewController = [[UINavigationController alloc] initWithRootViewController:[SerranoController new]];
    [self.window makeKeyAndVisible];
    return YES;
}
@end

int main(int argc, char *argv[]) {
    @autoreleasepool { return UIApplicationMain(argc, argv, nil, NSStringFromClass([SerranoApp class])); }
}

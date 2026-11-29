package main

import (
	"context"
	"crypto/x509"
	"fmt"
	"os"
	"time"

	"github.com/spiffe/go-spiffe/v2/workloadapi"
)

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()

	expected := "spiffe://trustmesh.local/ns/trustmesh-integration-test/sa/trustmesh-integration-verifier"

	source, err := workloadapi.NewX509Source(
		ctx,
		workloadapi.WithClientOptions(
			workloadapi.WithAddr("unix:///run/spire/sockets/spire-agent.sock"),
		),
	)
	if err != nil {
		fmt.Fprintf(os.Stderr, "FAIL: Workload API connection: %v\n", err)
		os.Exit(1)
	}
	defer source.Close()

	svid, err := source.GetX509SVID()
	if err != nil {
		fmt.Fprintf(os.Stderr, "FAIL: SVID retrieval: %v\n", err)
		os.Exit(1)
	}

	if len(svid.Certificates) == 0 {
		fmt.Fprintln(os.Stderr, "FAIL: No certificates returned")
		os.Exit(1)
	}

	cert := svid.Certificates[0]

	fmt.Println("===== TRUSTMESH SPIFFE X.509-SVID VERIFICATION =====")
	fmt.Println("SPIFFE ID:", svid.ID.String())
	fmt.Println("Certificate subject:", cert.Subject.String())
	fmt.Println("Certificate issuer:", cert.Issuer.String())
	fmt.Println("Not Before:", cert.NotBefore.UTC().Format(time.RFC3339))
	fmt.Println("Not After:", cert.NotAfter.UTC().Format(time.RFC3339))
	fmt.Println("Serial number:", cert.SerialNumber.String())
	fmt.Println("Signature algorithm:", cert.SignatureAlgorithm.String())

	fmt.Println("URI SANs:")
	for _, uri := range cert.URIs {
		fmt.Println(" -", uri.String())
	}

	if svid.ID.String() != expected {
		fmt.Fprintf(os.Stderr, "FAIL: Unexpected SPIFFE ID: %s\n", svid.ID)
		os.Exit(1)
	}

	found := false
	for _, uri := range cert.URIs {
		if uri.String() == expected {
			found = true
		}
	}
	if !found {
		fmt.Fprintln(os.Stderr, "FAIL: Expected SPIFFE URI SAN missing")
		os.Exit(1)
	}

	now := time.Now()
	if now.Before(cert.NotBefore) || !now.Before(cert.NotAfter) {
		fmt.Fprintln(os.Stderr, "FAIL: Certificate outside validity period")
		os.Exit(1)
	}

	if cert.KeyUsage&x509.KeyUsageDigitalSignature == 0 {
		fmt.Fprintln(os.Stderr, "FAIL: Digital signature key usage missing")
		os.Exit(1)
	}

	fmt.Println("RESULT: PASS")
	fmt.Println("Verified workload SPIFFE identity, URI SAN and certificate validity")
}
